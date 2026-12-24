import { expect } from "chai";
import { network } from "hardhat";
import {
  chainIdInfoMap,
  CIRCUIT_ID_V4,
  contractsInfo,
  TEN_YEARS,
  TRANSPARENT_UPGRADEABLE_PROXY_ABI,
  TRANSPARENT_UPGRADEABLE_PROXY_BYTECODE,
} from "../../../helpers/constants";
import { getChainId } from "../../../helpers/helperUtils";
import { packV3ValidatorParams } from "../../utils/validator-pack-utils";
import {
  packCrossChainProofs,
  packGlobalStateUpdateWithSignature,
  packIdentityStateUpdateWithSignature,
  packZKProofBls,
} from "../../utils/packData";
import { prepareInputsBls } from "../../utils/state-utils";
import { CredentialAtomicQueryV4ValidatorWithGroth16VerifierStubModule } from "../../../ignition/modules/deployEverythingBasicStrategy/testHelpers";
import CredentialAtomicQueryV4ValidatorModule from "../../../ignition/modules/deployEverythingBasicStrategy/credentialAtomicQueryV4Validator";
import { CURVES } from "../../../ignition/modules/curves";
import bjjProof from "./data/valid_bjj_user_genesis_v4.json";
import bjjProof_16_16_64_16_32 from "./data-16-16-64-16-32/valid_bjj_user_genesis_v4.json";

const { ethers, networkHelpers, ignition } = await network.connect();

const ID_TYPE = "0x0112";
const CIRCUIT_IDS = Object.values(CIRCUIT_ID_V4);

// The public signals of the V4 on-chain circuits, in circuit order.
const SIGNALS = [
  "userID",
  "circuitQueryHash",
  "issuerState",
  "linkID",
  "nullifier",
  "operatorOutput",
  "proofType",
  "requestID",
  "challenge",
  "gistRoot",
  "issuerID",
  "issuerClaimNonRevState",
  "timestamp",
  "isBJJAuthEnabled",
] as const;
type Signals = Record<(typeof SIGNALS)[number], bigint>;

// The circuit writes the sender into the challenge as a little endian number.
const reverseBytes = (hex: string) => ethers.hexlify(ethers.getBytes(hex).reverse());
const toChallenge = (address: string) => BigInt(reverseBytes(address));

const metadataFor = (circuitId: string) =>
  ethers.AbiCoder.defaultAbiCoder().encode(["string"], [circuitId]);

const words = (length: number) => new Array(length).fill("0");
const stubProof = (signals: Signals) =>
  packZKProofBls(
    SIGNALS.map((name) => signals[name].toString()),
    words(4),
    words(8),
    words(4),
  );

async function deployStubFixture() {
  const oracleSigningAddress = chainIdInfoMap.get(await getChainId())?.oracleSigningAddress;
  const contracts = await ignition.deploy(
    CredentialAtomicQueryV4ValidatorWithGroth16VerifierStubModule,
    {
      parameters: {
        CrossChainProofValidatorBlsModule: { oracleSigningAddress: oracleSigningAddress! },
        StateBlsProxyModule: { defaultIdType: ID_TYPE },
      },
    },
  );
  const validator: any = contracts.credentialAtomicQueryV4Validator;
  const state: any = contracts.state;

  const genesisUtils = await ethers.deployContract("GenesisUtilsWrapper");
  const [sender, issuer] = await ethers.getSigners();
  const userID: bigint = await genesisUtils.calcOnchainIdFromAddress(ID_TYPE, sender.address);
  const issuerID: bigint = await genesisUtils.calcOnchainIdFromAddress(ID_TYPE, issuer.address);

  // Ethereum-based identities transit without a proof. Each call replaces the GIST root.
  const transitIssuer = async (oldState: bigint, newState: bigint) => {
    await state
      .connect(issuer)
      .transitStateGeneric(issuerID, oldState, newState, oldState === 0n, 1, "0x");
  };
  await transitIssuer(0n, 100n);
  const gistRoot: bigint = await state.getGISTRoot();

  return {
    validator,
    verifiers: {
      [CIRCUIT_ID_V4.AtomicQueryV4OnChain]: contracts.verifierStub as any,
      [CIRCUIT_ID_V4.AtomicQueryV4OnChain_16_16_64_16_32]:
        contracts.verifierStub_16_16_64_16_32 as any,
    },
    sender: sender.address,
    userID,
    issuerID,
    gistRoot,
    transitIssuer,
  };
}

type Fixture = Awaited<ReturnType<typeof deployStubFixture>>;

// A request and public signals that pass every check. Cases change one thing at a time.
async function validRequest({ sender, userID, issuerID, gistRoot }: Fixture, circuitId: string) {
  const signals: Signals = {
    userID,
    circuitQueryHash: 4321n,
    issuerState: 100n,
    linkID: 11n,
    nullifier: 22n,
    operatorOutput: 33n,
    proofType: 1n,
    requestID: 44n,
    challenge: toChallenge(sender),
    gistRoot,
    issuerID,
    issuerClaimNonRevState: 100n,
    timestamp: BigInt(await networkHelpers.time.latest()),
    isBJJAuthEnabled: 1n,
  };
  const query = {
    schema: 1n,
    claimPathKey: 2n,
    operator: 1n,
    slotIndex: 0n,
    value: [3n],
    queryHash: signals.circuitQueryHash,
    circuitIds: [circuitId],
    skipClaimRevocationCheck: false,
    groupID: 1n,
    nullifierSessionID: 5n,
    proofType: 1n,
    verifierID: 6n,
  };
  return {
    signals,
    query,
    allowedIssuers: [] as bigint[],
    metadata: metadataFor(circuitId),
    sender,
  };
}

type Request = Awaited<ReturnType<typeof validRequest>>;

function verify(validator: any, request: Request) {
  const { sender, signals, query, allowedIssuers, metadata } = request;
  return validator.verify(
    sender,
    stubProof(signals),
    packV3ValidatorParams(query, allowedIssuers),
    metadata,
  );
}

const responseFields = (result: any[]) =>
  Object.fromEntries(result.map((field) => [field.name, field.value]));

describe("Atomic V4 Validator", function () {
  const fixture = () => networkHelpers.loadFixture(deployStubFixture);

  for (const circuitId of CIRCUIT_IDS) {
    describe(`Tests for circuitId ${circuitId}`, function () {
      async function setup() {
        const contracts = await fixture();
        return { ...contracts, request: await validRequest(contracts, circuitId) };
      }

      it("returns the public signals as response fields", async () => {
        const { validator, request } = await setup();
        const { userID, linkID, nullifier, timestamp, issuerID } = request.signals;

        expect(responseFields(await verify(validator, request))).to.deep.equal({
          userID,
          linkID,
          nullifier,
          timestamp,
          issuerID,
          isEmbeddedAuthVerified: 1n,
        });
      });

      it("returns operatorOutput for selective disclosure", async () => {
        const { validator, request } = await setup();
        request.query.operator = 16n;

        const fields = responseFields(await verify(validator, request));

        expect(fields.operatorOutput).to.equal(request.signals.operatorOutput);
      });

      it("accepts an issuer on the allowed list", async () => {
        const { validator, request } = await setup();
        request.allowedIssuers = [123n, request.signals.issuerID];

        await verify(validator, request);
      });

      it("accepts any proof type when the query does not ask for one", async () => {
        const { validator, request } = await setup();
        request.query.proofType = 0n;
        request.signals.proofType = 2n;

        await verify(validator, request);
      });

      const rejected: [string, string, (request: Request) => void][] = [
        [
          "an issuer that is not on the allowed list",
          "IssuerIsNotOnTheAllowedIssuersList",
          (r) => (r.allowedIssuers = [123n]),
        ],
        [
          "a proof older than the expiration timeout",
          "GeneratedProofIsOutdated",
          (r) => (r.signals.timestamp -= 3700n),
        ],
        [
          "a proof from the future",
          "ProofGeneratedInTheFutureIsNotValid",
          (r) => (r.signals.timestamp += 3600n),
        ],
        [
          "a proof type other than the requested one",
          "ProofTypeShouldMatchTheRequestedOneInQuery",
          (r) => (r.signals.proofType = 2n),
        ],
        [
          "a zero nullifier when a session is requested",
          "InvalidNullifyPubSignal",
          (r) => (r.signals.nullifier = 0n),
        ],
        [
          "a challenge for another sender",
          "ChallengeShouldMatchTheSender",
          (r) => (r.sender = ethers.ZeroAddress),
        ],
      ];
      for (const [name, error, change] of rejected) {
        it(`rejects ${name}`, async () => {
          const { validator, request } = await setup();
          change(request);

          await expect(verify(validator, request)).to.be.revertedWithCustomError(validator, error);
        });
      }

      for (const [groupID, linkID] of [
        [1n, 0n],
        [0n, 11n],
      ]) {
        it(`rejects groupID ${groupID} with linkID ${linkID}`, async () => {
          const { validator, request } = await setup();
          request.query.groupID = groupID;
          request.signals.linkID = linkID;

          await expect(verify(validator, request))
            .to.be.revertedWithCustomError(validator, "InvalidGroupIDOrLinkID")
            .withArgs(groupID, linkID);
        });
      }

      it("rejects a query hash other than the requested one", async () => {
        const { validator, request } = await setup();
        request.query.queryHash = 999n;

        await expect(verify(validator, request))
          .to.be.revertedWithCustomError(validator, "QueryHashDoesNotMatchTheRequestedOne")
          .withArgs(999n, request.signals.circuitQueryHash);
      });

      for (const [signal, message] of [
        ["issuerState", "State entry not found"],
        ["issuerClaimNonRevState", "State entry not found"],
        ["gistRoot", "GIST root entry not found"],
      ] as const) {
        it(`rejects an unpublished ${signal}`, async () => {
          const { validator, request } = await setup();
          request.signals[signal] = 999n;

          await expect(verify(validator, request)).to.be.revertedWith(message);
        });
      }

      it("rejects a revocation state that was replaced too long ago", async () => {
        const { validator, request, transitIssuer } = await setup();
        await transitIssuer(100n, 200n);
        await validator.setRevocationStateExpirationTimeout(10);
        await networkHelpers.time.increase(60);

        await expect(verify(validator, request)).to.be.revertedWithCustomError(
          validator,
          "NonRevocationStateOfIssuerIsExpired",
        );
      });

      it("rejects a GIST root that was replaced too long ago", async () => {
        const { validator, request, transitIssuer } = await setup();
        await transitIssuer(100n, 200n);
        await validator.setGISTRootExpirationTimeout(10);
        await networkHelpers.time.increase(60);

        await expect(verify(validator, request)).to.be.revertedWithCustomError(
          validator,
          "GistRootIsExpired",
        );
      });

      describe("without BJJ auth", function () {
        async function setupEthAuth() {
          const contracts = await setup();
          contracts.request.signals.isBJJAuthEnabled = 0n;
          // Not a published root: the GIST is not consulted on this path.
          contracts.request.signals.gistRoot = 999n;
          return contracts;
        }

        it("accepts the sender's own Ethereum-based userID", async () => {
          const { validator, request } = await setupEthAuth();

          await verify(validator, request);
        });

        it("rejects a userID that does not belong to the sender", async () => {
          const { validator, request, issuerID } = await setupEthAuth();
          request.signals.userID = issuerID;

          await expect(verify(validator, request)).to.be.revertedWithCustomError(
            validator,
            "UserIDDoesNotCorrespondToTheSender",
          );
        });
      });
    });
  }

  describe("circuit id routing", function () {
    for (const [rejecting, accepting] of [CIRCUIT_IDS, [...CIRCUIT_IDS].reverse()]) {
      it(`sends a ${rejecting} proof to its own verifier only`, async () => {
        const contracts = await fixture();
        await contracts.verifiers[rejecting].stub_setVerifyResult(false);

        await expect(
          verify(contracts.validator, await validRequest(contracts, rejecting)),
        ).to.be.revertedWithCustomError(contracts.validator, "ProofIsNotValid");
        await verify(contracts.validator, await validRequest(contracts, accepting));
      });
    }

    it("rejects a metadata circuit id other than the requested one", async () => {
      const contracts = await fixture();
      const request = await validRequest(contracts, CIRCUIT_IDS[0]);
      request.metadata = metadataFor(CIRCUIT_IDS[1]);

      await expect(verify(contracts.validator, request))
        .to.be.revertedWithCustomError(contracts.validator, "WrongCircuitID")
        .withArgs(CIRCUIT_IDS[1]);
    });

    it("rejects a circuit id with no registered verifier", async () => {
      const contracts = await fixture();
      const request = await validRequest(contracts, "credentialAtomicQueryV3OnChain");

      await expect(verify(contracts.validator, request)).to.be.revertedWithCustomError(
        contracts.validator,
        "VerifierAddressShouldNotBeZero",
      );
    });

    for (const circuitIds of [[], CIRCUIT_IDS]) {
      it(`rejects a query with ${circuitIds.length} circuit ids`, async () => {
        const contracts = await fixture();
        const request = await validRequest(contracts, CIRCUIT_IDS[0]);
        request.query.circuitIds = circuitIds;

        await expect(verify(contracts.validator, request)).to.be.revertedWithCustomError(
          contracts.validator,
          "CircuitsLengthShouldBeOne",
        );
      });
    }
  });

  describe("contract configuration", function () {
    it("supports the two V4 circuit ids, each with its own verifier", async () => {
      const { validator, verifiers } = await fixture();

      expect(await validator.getSupportedCircuitIds()).to.deep.equal([
        "credentialAtomicQueryV4OnChain",
        "credentialAtomicQueryV4OnChain-16-16-64-16-32",
      ]);
      for (const circuitId of CIRCUIT_IDS) {
        expect(await validator.getVerifierByCircuitId(circuitId)).to.equal(
          verifiers[circuitId].target,
        );
      }
    });

    it("names each public signal at its circuit position", async () => {
      const { validator } = await fixture();

      for (const [index, name] of SIGNALS.entries()) {
        expect(await validator.inputIndexOf(name)).to.equal(index);
      }
    });

    it("check version", async () => {
      const { validator } = await fixture();

      expect(await validator.version()).to.equal(contractsInfo.VALIDATOR_V4.version);
    });

    it("check getRequestParam", async () => {
      const contracts = await fixture();
      const { query } = await validRequest(contracts, CIRCUIT_IDS[0]);
      const params = packV3ValidatorParams({
        ...query,
        verifierID: 7n,
        nullifierSessionID: 8n,
        groupID: 9n,
      });

      for (const [name, value] of [
        ["groupID", 9n],
        ["verifierID", 7n],
        ["nullifierSessionID", 8n],
      ]) {
        expect(await contracts.validator.getRequestParam(params, name)).to.deep.equal([
          name,
          value,
        ]);
      }
      await expect(
        contracts.validator.getRequestParam(params, "schema"),
      ).to.be.revertedWithCustomError(contracts.validator, "RequestParamNameNotFound");
    });

    it("starts with one hour expiration timeouts", async () => {
      const { validator } = await fixture();

      expect(await validator.getProofExpirationTimeout()).to.equal(3600n);
      expect(await validator.getRevocationStateExpirationTimeout()).to.equal(3600n);
      expect(await validator.getGISTRootExpirationTimeout()).to.equal(3600n);
    });

    it("rejects initialization with fewer verifiers than circuit ids", async () => {
      const [owner] = await ethers.getSigners();
      const implementation = await ethers.deployContract(contractsInfo.VALIDATOR_V4.name);
      const initializeData = implementation.interface.encodeFunctionData("initialize", [
        owner.address,
        [owner.address],
        CIRCUIT_IDS,
        owner.address,
      ]);
      const proxy = new ethers.ContractFactory(
        TRANSPARENT_UPGRADEABLE_PROXY_ABI,
        TRANSPARENT_UPGRADEABLE_PROXY_BYTECODE,
        owner,
      );

      await expect(
        proxy.deploy(implementation.target, owner.address, initializeData),
      ).to.be.revertedWithCustomError(implementation, "VerifierAddressesAndCircuitIDsMismatch");
    });
  });
});

// Proofs and public signals as the circuit build wrote them. The identities and the GIST root in
// them exist on no chain, so the State learns them from the oracle: their id type is not one it
// supports itself.
const REAL_PROOFS = [
  {
    circuitId: CIRCUIT_ID_V4.AtomicQueryV4OnChain,
    json: bjjProof,
    wrapper: "Groth16VerifierCredentialAtomicQueryV4OnChainWrapper",
    otherJson: bjjProof_16_16_64_16_32,
  },
  {
    circuitId: CIRCUIT_ID_V4.AtomicQueryV4OnChain_16_16_64_16_32,
    json: bjjProof_16_16_64_16_32,
    wrapper: "Groth16VerifierCredentialAtomicQueryV4OnChain_16_16_64_16_32Wrapper",
    otherJson: bjjProof,
  },
];
const PROOF_ID_TYPE = "0x0112";
const LOCAL_ID_TYPE = "0x0212";

async function deployRealVerifierFixture() {
  const [oracle] = await ethers.getSigners();
  const oracleSigningAddress = chainIdInfoMap.get(await getChainId())?.oracleSigningAddress;
  const contracts = await ignition.deploy(CredentialAtomicQueryV4ValidatorModule, {
    parameters: {
      CrossChainProofValidatorBlsModule: { oracleSigningAddress: oracleSigningAddress! },
      StateBlsProxyModule: { defaultIdType: LOCAL_ID_TYPE },
    },
  });
  const validator: any = contracts.credentialAtomicQueryV4Validator;
  const state: any = contracts.state;
  await validator.setProofExpirationTimeout(TEN_YEARS);

  const signals = bjjProof.pub_signals.map(BigInt);
  const signal = (name: (typeof SIGNALS)[number]) => signals[SIGNALS.indexOf(name)];
  const timestamp = BigInt(await networkHelpers.time.latest());
  const domain = CURVES.bls12381.crossChainProofDomain;
  const sign = [oracle, false, false, domain] as const;
  await state.processCrossChainProofs(
    packCrossChainProofs([
      {
        proofType: "globalStateProof",
        proof: await packGlobalStateUpdateWithSignature(
          { timestamp, idType: PROOF_ID_TYPE, root: signal("gistRoot"), replacedAtTimestamp: 0n },
          ...sign,
        ),
      },
      {
        proofType: "stateProof",
        proof: await packIdentityStateUpdateWithSignature(
          {
            timestamp,
            id: signal("issuerID"),
            state: signal("issuerState"),
            replacedAtTimestamp: 0n,
          },
          ...sign,
        ),
      },
    ]),
  );

  return { validator };
}

describe("Atomic V4 Validator with the circuit verifiers", function () {
  for (const { circuitId, json, wrapper, otherJson } of REAL_PROOFS) {
    describe(`Tests for circuitId ${circuitId}`, function () {
      async function setup() {
        const contracts = await networkHelpers.loadFixture(deployRealVerifierFixture);
        const { inputs, pi_a, pi_b, pi_c } = prepareInputsBls(json);
        const signals = Object.fromEntries(
          SIGNALS.map((name, i) => [name, BigInt(inputs[i])]),
        ) as Signals;
        // The query the proof was generated for.
        const query = {
          schema: 180410020913331409885634153623124536270n,
          claimPathKey: 0n,
          operator: 1n,
          slotIndex: 2n,
          value: [10n],
          queryHash: signals.circuitQueryHash,
          circuitIds: [circuitId],
          skipClaimRevocationCheck: false,
          groupID: 0n,
          nullifierSessionID: 0n,
          proofType: 1n,
          verifierID: 21929109382993718606847853573861987353620810345503358891473103689157378049n,
        };
        const submit = (proof: { inputs: string[]; a: string[]; b: string[]; c: string[] }) =>
          contracts.validator.verify(
            ethers.getAddress(reverseBytes(ethers.toBeHex(signals.challenge, 20))),
            packZKProofBls(proof.inputs, proof.a, proof.b, proof.c),
            packV3ValidatorParams(query),
            metadataFor(circuitId),
          );
        return { ...contracts, signals, proof: { inputs, a: pi_a, b: pi_b, c: pi_c }, submit };
      }

      it("accepts a genuine proof", async () => {
        const { proof, submit } = await setup();

        expect(responseFields(await submit(proof))).to.deep.equal({
          userID: 24703871179451681369520814116923574420869251440724309374411954427643105793n,
          linkID: 0n,
          nullifier: 0n,
          timestamp: 1642074362n,
          issuerID: 23163607736452396180113035407278858074972442588091614327168883914134524417n,
          isEmbeddedAuthVerified: 1n,
        });
      });

      // The validator does not check requestID, so only the proof check can catch this.
      it("rejects a genuine proof with a changed public signal", async () => {
        const { validator, signals, proof, submit } = await setup();
        const inputs = [...proof.inputs];
        inputs[SIGNALS.indexOf("requestID")] = (signals.requestID + 1n).toString();

        await expect(submit({ ...proof, inputs })).to.be.revertedWithCustomError(
          validator,
          "ProofIsNotValid",
        );
      });

      it("rejects a proof with one point replaced by another", async () => {
        const { validator, proof, submit } = await setup();

        await expect(submit({ ...proof, a: proof.c })).to.be.revertedWithCustomError(
          validator,
          "ProofIsNotValid",
        );
      });

      it("rejects a proof of the other V4 circuit", async () => {
        const { validator, submit } = await setup();
        const { inputs, pi_a, pi_b, pi_c } = prepareInputsBls(otherJson);

        await expect(submit({ inputs, a: pi_a, b: pi_b, c: pi_c })).to.be.revertedWithCustomError(
          validator,
          "ProofIsNotValid",
        );
      });

      it("rejects a wrong number of public signals", async () => {
        const { proof, submit } = await setup();
        const verifier = await ethers.getContractFactory(wrapper);

        await expect(submit({ ...proof, inputs: proof.inputs.slice(0, 13) }))
          .to.be.revertedWithCustomError(verifier, "ExpectedArrayLength")
          .withArgs(14n, 13n);
      });
    });
  }
});
