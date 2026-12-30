import { expect } from "chai";
import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import { CircuitId } from "@0xpolygonid/js-sdk";
import { network } from "hardhat";
import { chainIdInfoMap, CIRCUIT_ID_V4, TEN_YEARS } from "../../helpers/constants";
import { getChainId } from "../../helpers/helperUtils";
import {
  packCrossChainProofs,
  packGlobalStateUpdateWithSignature,
  packIdentityStateUpdateWithSignature,
  packZKProof,
  packZKProofBls,
} from "../utils/packData";
import { prepareInputs, prepareInputsBls, publishState } from "../utils/state-utils";
import { packV3ValidatorParams } from "../utils/validator-pack-utils";
import { CURVES } from "../../ignition/modules/curves";
import UniversalVerifierModule from "../../ignition/modules/deployEverythingBasicStrategy/universalVerifier";
import UniversalVerifierV4Module from "../../ignition/modules/deployEverythingBasicStrategy/universalVerifierV4";
import CredentialAtomicQueryV3ValidatorModule from "../../ignition/modules/deployEverythingBasicStrategy/credentialAtomicQueryV3Validator";
import CredentialAtomicQueryV3StableValidatorModule from "../../ignition/modules/deployEverythingBasicStrategy/credentialAtomicQueryV3StableValidator";
import CredentialAtomicQueryV4ValidatorModule from "../../ignition/modules/deployEverythingBasicStrategy/credentialAtomicQueryV4Validator";
import issuerFirstTransitionV3 from "../validators/common-data/issuer_from_genesis_state_to_first_transition_v3.json";
import proofV3Beta from "../validators/v3/data/valid_bjj_user_genesis_v3.json";
import proofV3 from "../validators/v3-stable/data/valid_bjj_user_genesis_v3.json";
import proofV3_16_16_64_16_32 from "../validators/v3-stable/data-16-16-64-16-32/valid_bjj_user_genesis_v3.json";
import proofV4 from "../validators/v4/data/valid_bjj_user_genesis_v4.json";
import proofV4_16_16_64_16_32 from "../validators/v4/data-16-16-64-16-32/valid_bjj_user_genesis_v4.json";

// Gas of submitResponse with one real credentialAtomicQuery proof and the embeddedAuth method.
// The proof system comes with the circuit: V3 proofs are over BN254 and V4 proofs over BLS12-381.
// Run it alone to read the table:
//   npx hardhat test test/verifier/universal-verifier-submit-gas.test.ts
// Add --build-profile production to measure with the optimizer enabled in every contract.

const { ethers, networkHelpers, ignition } = await network.connect();

// One deployment, so that a verifier and the validators of its curve share the State.
const SubmitGasModule = buildModule("SubmitGasModule", (m) => {
  const bn254 = m.useModule(UniversalVerifierModule);
  const bls = m.useModule(UniversalVerifierV4Module);
  return {
    UniversalVerifier: bn254.universalVerifier,
    UniversalVerifierV4: bls.universalVerifier,
    verifierLib: bn254.verifierLib,
    state: bn254.state,
    stateBls: bls.state,
    v3Beta: m.useModule(CredentialAtomicQueryV3ValidatorModule).credentialAtomicQueryV3Validator,
    v3: m.useModule(CredentialAtomicQueryV3StableValidatorModule)
      .credentialAtomicQueryV3StableValidator,
    v4: m.useModule(CredentialAtomicQueryV4ValidatorModule).credentialAtomicQueryV4Validator,
  };
});

const VERIFIERS = ["UniversalVerifier", "UniversalVerifierV4"] as const;

const VERIFIER_ID = 21929109382993718606847853573861987353620810345503358891473103689157378049n;
const V3_QUERY = {
  schema: 267831521922558027206082390043321796944n,
  claimPathKey: 20376033832371109177683048456014525905119173674985843915445634726167450989630n,
  operator: 2n,
  slotIndex: 0n,
  value: 20010101n,
  groupID: 1n, // the V3 proofs have a linkID, so they only fit a grouped request
  nullifierSessionID: 1234569n,
};
const V4_QUERY = {
  schema: 180410020913331409885634153623124536270n,
  claimPathKey: 0n,
  operator: 1n,
  slotIndex: 2n,
  value: 10n,
  groupID: 0n,
  nullifierSessionID: 0n,
};

const V3 = { curve: "BN254", query: V3_QUERY, pairing: 0x08 } as const;
const V4 = { curve: "BLS12-381", query: V4_QUERY, pairing: 0x0f } as const;
const CASES = [
  { ...V3, validator: "v3Beta", circuitId: CircuitId.AtomicQueryV3OnChain, json: proofV3Beta },
  { ...V3, validator: "v3", circuitId: CircuitId.AtomicQueryV3OnChainStable, json: proofV3 },
  {
    ...V3,
    validator: "v3",
    circuitId: `${CircuitId.AtomicQueryV3OnChainStable}-16-16-64-16-32`,
    json: proofV3_16_16_64_16_32,
  },
  { ...V4, validator: "v4", circuitId: CIRCUIT_ID_V4.AtomicQueryV4OnChain, json: proofV4 },
  {
    ...V4,
    validator: "v4",
    circuitId: CIRCUIT_ID_V4.AtomicQueryV4OnChain_16_16_64_16_32,
    json: proofV4_16_16_64_16_32,
  },
] as const;

function packProof({ curve, json }: (typeof CASES)[number]) {
  const [prepare, pack] =
    curve === "BN254" ? [prepareInputs, packZKProof] : [prepareInputsBls, packZKProofBls];
  const { inputs, pi_a, pi_b, pi_c } = prepare(json);
  return pack(inputs, pi_a, pi_b, pi_c);
}

// The circuits write the sender into the challenge as a little endian number.
const senderOf = (json: { pub_signals: string[] }) =>
  ethers.getAddress(
    ethers.hexlify(ethers.getBytes(ethers.toBeHex(BigInt(json.pub_signals[8]), 20)).reverse()),
  );

type Frame = { to: string; gasUsed: string; calls?: Frame[] };

// The outermost calls to an address: what they call is already part of their gas.
function callsTo(frame: Frame, address: string): Frame[] {
  return (frame.calls ?? []).flatMap((call) =>
    call.to?.toLowerCase() === address.toLowerCase() ? [call] : callsTo(call, address),
  );
}
const gasOf = (frames: Frame[]) => frames.reduce((sum, f) => sum + Number(f.gasUsed), 0);

describe("Gas of submitResponse with credentialAtomicQuery V3 and V4 proofs", function () {
  const rows: Record<string, string | number>[] = [];

  async function deployFixture() {
    const [owner] = await ethers.getSigners();
    const oracleSigningAddress = chainIdInfoMap.get(await getChainId())!.oracleSigningAddress;
    const contracts: any = await ignition.deploy(SubmitGasModule, {
      parameters: {
        CrossChainProofValidatorModule: { oracleSigningAddress },
        CrossChainProofValidatorBlsModule: { oracleSigningAddress },
        StateProxyModule: { defaultIdType: "0x0112" },
        StateBlsProxyModule: { defaultIdType: "0x0212" },
      },
    });

    for (const validator of [contracts.v3Beta, contracts.v3, contracts.v4]) {
      await validator.setProofExpirationTimeout(TEN_YEARS);
      for (const name of VERIFIERS) {
        await contracts[name].addValidatorToWhitelist(validator.target);
      }
    }
    for (const name of VERIFIERS) {
      const verifier = contracts[name];
      await verifier.setVerifierID(VERIFIER_ID);
      await verifier.setAuthMethod({
        authMethod: "embeddedAuth",
        validator: verifier.target,
        params: "0x",
      });
    }

    // The states the proofs were generated against.
    await publishState(ethers, contracts.state, issuerFirstTransitionV3 as any);
    const signals = proofV4.pub_signals.map(BigInt);
    const timestamp = BigInt(await networkHelpers.time.latest());
    const update = { timestamp, replacedAtTimestamp: 0n };
    const sign = [owner, false, false, CURVES.bls12381.crossChainProofDomain] as const;
    await contracts.stateBls.processCrossChainProofs(
      packCrossChainProofs([
        {
          proofType: "globalStateProof",
          proof: await packGlobalStateUpdateWithSignature(
            { ...update, idType: "0x0112", root: signals[9] },
            ...sign,
          ),
        },
        {
          proofType: "stateProof",
          proof: await packIdentityStateUpdateWithSignature(
            { ...update, id: signals[10], state: signals[2] },
            ...sign,
          ),
        },
      ]),
    );
    return { ...contracts, owner };
  }

  for (const testCase of CASES) {
    for (const verifierName of VERIFIERS) {
      it(`${verifierName}: ${testCase.circuitId} (${testCase.curve})`, async () => {
        // A fresh deployment for each case, so that every submission writes to the same cold slots.
        const contracts = await networkHelpers.loadFixture(deployFixture);
        const verifier = contracts[verifierName];
        const validator = contracts[testCase.validator];
        const { circuitId, query, json } = testCase;

        const requestOf = (requestId: number, nullifierSessionID: bigint) => ({
          requestId,
          metadata: "0x",
          validator: validator.target,
          creator: contracts.owner.address,
          params: packV3ValidatorParams({
            ...query,
            nullifierSessionID,
            // Padded as real requests are. The verifier reads all of it from storage.
            value: [query.value, ...new Array(63).fill(0n)],
            queryHash: json.pub_signals[1],
            circuitIds: [circuitId],
            skipClaimRevocationCheck: false,
            proofType: 1n,
            verifierID: VERIFIER_ID,
          }),
        });
        // A group needs two requests. Only the first one is answered.
        await verifier.setRequests(
          query.groupID === 0n
            ? [requestOf(1, query.nullifierSessionID)]
            : [requestOf(1, query.nullifierSessionID), requestOf(2, 0n)],
        );

        const sender = senderOf(json);
        await networkHelpers.impersonateAccount(sender);
        await networkHelpers.setBalance(sender, ethers.parseEther("10"));
        const tx = await verifier.connect(await ethers.getSigner(sender)).submitResponse(
          { authMethod: "embeddedAuth", proof: "0x" },
          [
            {
              requestId: 1,
              proof: packProof(testCase),
              metadata: ethers.AbiCoder.defaultAbiCoder().encode(["string"], [circuitId]),
            },
          ],
          "0x",
        );
        const receipt = await tx.wait();

        expect(await verifier.isRequestProofVerified(sender, 1)).to.be.true;
        expect(await verifier.getResponseFieldValue(1, sender, "userID")).to.equal(
          BigInt(json.pub_signals[0]),
        );

        const trace: Frame = await ethers.provider.send("debug_traceTransaction", [
          tx.hash,
          { tracer: "callTracer" },
        ]);
        // Proves that the pairing of the expected curve ran in this transaction.
        expect(callsTo(trace, ethers.toBeHex(testCase.pairing, 20))).to.have.lengthOf(1);

        const [validation] = callsTo(trace, validator.target);
        const groth16 = gasOf(
          callsTo(validation, await validator.getVerifierByCircuitId(circuitId)),
        );
        const state = testCase.curve === "BN254" ? contracts.state : contracts.stateBls;
        const stateChecks = gasOf(callsTo(validation, state.target));
        // Writing the response fields is by far the largest call to the library.
        const writeResults = Math.max(
          ...callsTo(trace, contracts.verifierLib.target).map((f) => Number(f.gasUsed)),
        );
        const gasUsed = Number(receipt.gasUsed);
        rows.push({
          circuit: circuitId.replace("credentialAtomicQuery", ""),
          curve: testCase.curve,
          verifier: verifierName,
          gasUsed,
          groth16,
          stateChecks,
          validatorOther: Number(validation.gasUsed) - groth16 - stateChecks,
          writeResults,
          // The base cost, the calldata and reading the request from storage.
          rest: gasUsed - Number(validation.gasUsed) - writeResults,
        });
      });
    }
  }

  // Two differences between the fixtures, not between the circuits, make V4 look cheaper: its
  // linkID and nullifier are 0 (writeResults), and its states are cross-chain ones (stateChecks).
  after(() => console.table(rows));
});
