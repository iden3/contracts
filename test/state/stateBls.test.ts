import { expect } from "chai";
import hre, { network } from "hardhat";
import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import { buildPoseidonOpt } from "circomlibjs";
import { chainIdInfoMap, SMT_MAX_DEPTH } from "../../helpers/constants";
import { getChainId } from "../../helpers/helperUtils";
import { prepareInputsBls } from "../utils/state-utils";
import {
  packCrossChainProofs,
  packGlobalStateUpdateWithSignature,
  packIdentityStateUpdateWithSignature,
} from "../utils/packData";
import authV4Json from "../integration-tests/data/user_genesis_authV4.json";
import StateModule, {
  StateBlsModule,
} from "../../ignition/modules/deployEverythingBasicStrategy/state";
import { CURVES, PoseidonCurve } from "../../ignition/modules/curves";
import {
  PoseidonBls1Module,
  PoseidonBls2Module,
  PoseidonBls3Module,
  SmtLibBlsModule,
} from "../../ignition/modules/libraries";
import {
  CrossChainProofValidatorModule,
  StateBlsModule as StateBlsUpgradeModule,
  StateBlsProxyModule,
} from "../../ignition/modules/state";
import Create2AddressAnchorModule from "../../ignition/modules/create2AddressAnchor";

const { ethers, networkHelpers, ignition } = await network.connect();

const ID_TYPE = "0x0112";

// An identity that is not Ethereum-based, the kind that transits with a ZK proof.
const ZK_ID = 27421469027114773745011513799725419039783723398312596785118397457757012226n;
const ZK_ID_TYPE = "0x0281";

// An id type neither State supports, so what it knows about it comes from cross-chain proofs.
const REMOTE_ID_TYPE = "0x01A1";

const TRANSIT_BLS = "transitState(uint256,uint256,uint256,bool,uint256[4],uint256[8],uint256[4])";
const TRANSIT_BN254 =
  "transitState(uint256,uint256,uint256,bool,uint256[2],uint256[2][2],uint256[2])";
const INVALID_PROOF = "Zero-knowledge proof of state transition is not valid";

// Distinct words, so a verifier that gets them reordered sees a different proof.
const words = (from: number, length: number) => Array.from({ length }, (_, i) => BigInt(from + i));
const PROOF = { a: words(1, 4), b: words(5, 8), c: words(13, 4) };

const BothStatesModule = buildModule("BothStatesModule", (m) => {
  const bn128 = m.useModule(StateModule);
  const bls = m.useModule(StateBlsModule);
  return {
    state: bn128.state,
    stateLib: bn128.stateLib,
    stateBls: bls.state,
    stateLibBls: bls.stateLib,
    verifierBls: bls.groth16Verifier,
    validator: bn128.crossChainProofValidator,
    validatorBls: bls.crossChainProofValidator,
  };
});

// GIST root as SmtLib builds it, computed off chain: a leaf is H(index, value, 1), a middle node
// is H(left, right), an empty child is 0 and bit d of the index picks the child at depth d.
async function gistRootCalculator(curve: PoseidonCurve) {
  const poseidon = await buildPoseidonOpt(curve);
  const hash = (inputs: bigint[]): bigint => poseidon.F.toObject(poseidon(inputs));

  type Leaf = { index: bigint; hash: bigint };
  const node = (leaves: Leaf[], depth: number): bigint => {
    if (leaves.length === 0) return 0n;
    if (leaves.length === 1) return leaves[0].hash;
    const side = (bit: bigint) => leaves.filter((l) => ((l.index >> BigInt(depth)) & 1n) === bit);
    return hash([node(side(0n), depth + 1), node(side(1n), depth + 1)]);
  };

  return (entries: { id: bigint; state: bigint }[]) =>
    node(
      entries.map(({ id, state }) => {
        const index = hash([id]);
        return { index, hash: hash([index, state, 1n]) };
      }),
      0,
    );
}

async function expectStateTransitionV4(address: any) {
  const { deployedBytecode } = await hre.artifacts.readArtifact("Groth16VerifierStateTransitionV4");
  expect(await ethers.provider.getCode(address)).to.equal(deployedBytecode);
}

describe("StateBls", () => {
  let gistRoot: Record<PoseidonCurve, Awaited<ReturnType<typeof gistRootCalculator>>>;

  before(async () => {
    gistRoot = {
      bn128: await gistRootCalculator("bn128"),
      bls12381: await gistRootCalculator("bls12381"),
    };
  });

  async function identities(count: number) {
    const genesisUtils = await ethers.deployContract("GenesisUtilsWrapper");
    const signers = (await ethers.getSigners()).slice(0, count);
    return Promise.all(
      signers.map(async (signer, i) => ({
        signer,
        id: await genesisUtils.calcOnchainIdFromAddress(ID_TYPE, signer.address),
        state: BigInt(i + 1) * 1000n,
      })),
    );
  }

  // Ethereum-based identities prove ownership with msg.sender, so this needs no ZK verifier.
  async function transit(state: any, identity: Awaited<ReturnType<typeof identities>>[number]) {
    await state
      .connect(identity.signer)
      .transitStateGeneric(identity.id, 0, identity.state, true, 1, "0x");
  }

  describe("deployEverythingBasicStrategy modules", () => {
    async function deployBothStatesFixture() {
      const oracleSigningAddress = chainIdInfoMap.get(await getChainId())?.oracleSigningAddress;
      const contracts = await ignition.deploy(BothStatesModule, {
        parameters: {
          CrossChainProofValidatorModule: { oracleSigningAddress: oracleSigningAddress! },
          CrossChainProofValidatorBlsModule: { oracleSigningAddress: oracleSigningAddress! },
          StateProxyModule: { defaultIdType: ID_TYPE },
          StateBlsProxyModule: { defaultIdType: ID_TYPE },
        },
      });
      const [first, second] = await identities(2);
      return { ...contracts, first, second };
    }

    it("shares one StateLib between both States", async () => {
      const { state, stateBls, stateLib, stateLibBls } =
        await networkHelpers.loadFixture(deployBothStatesFixture);

      expect(stateBls.target).to.not.equal(state.target);
      expect(stateLibBls.target).to.equal(stateLib.target);
    });

    it("builds the single-leaf GIST root with each State's own curve", async () => {
      const { state, stateBls, first } = await networkHelpers.loadFixture(deployBothStatesFixture);

      await transit(state, first);
      await transit(stateBls, first);

      const root = await state.getGISTRoot();
      const rootBls = await stateBls.getGISTRoot();
      expect(rootBls).to.not.equal(root);
      expect(rootBls).to.equal(gistRoot.bls12381([first]));
      expect(root).to.equal(gistRoot.bn128([first]));
    });

    it("hashes GIST middle nodes with each State's own curve", async () => {
      const { state, stateBls, first, second } =
        await networkHelpers.loadFixture(deployBothStatesFixture);

      for (const identity of [first, second]) {
        await transit(state, identity);
        await transit(stateBls, identity);
      }

      const root = await state.getGISTRoot();
      const rootBls = await stateBls.getGISTRoot();
      expect(rootBls).to.not.equal(root);
      expect(rootBls).to.equal(gistRoot.bls12381([first, second]));
      expect(root).to.equal(gistRoot.bn128([first, second]));
      const proof = await stateBls.getGISTProof(second.id);
      expect(proof.existence).to.equal(true);
      expect(proof.siblings.length).to.equal(SMT_MAX_DEPTH);
      expect(proof.root).to.equal(rootBls);
    });

    it("is wired to the BLS12-381 state transition verifier", async () => {
      const { stateBls, verifierBls } = await networkHelpers.loadFixture(deployBothStatesFixture);

      expect(await stateBls.getVerifierBls()).to.equal(verifierBls.target);
      await expectStateTransitionV4(verifierBls.target);
    });

    // There is one default id type per chain and none per curve.
    it("takes one id on both curves, so an id does not say which curve it is from", async () => {
      const { state, stateBls, first } = await networkHelpers.loadFixture(deployBothStatesFixture);

      expect(await stateBls.getDefaultIdType()).to.equal(await state.getDefaultIdType());
      await transit(state, first);
      await transit(stateBls, first);
    });

    describe("cross-chain oracle signatures", () => {
      it("gives each State its own validator and domain", async () => {
        const { state, stateBls, validator, validatorBls } =
          await networkHelpers.loadFixture(deployBothStatesFixture);

        expect(await state.getCrossChainProofValidator()).to.equal(validator.target);
        expect(await stateBls.getCrossChainProofValidator()).to.equal(validatorBls.target);
        expect(validatorBls.target).to.not.equal(validator.target);
        expect(await validatorBls.DOMAIN_SEPARATOR()).to.not.equal(
          await validator.DOMAIN_SEPARATOR(),
        );
      });

      it("has a different domain name for every curve in the registry", () => {
        const names = Object.values(CURVES).map((spec) => spec.crossChainProofDomain.name);

        expect(new Set(names).size).to.equal(names.length);
      });

      async function signedFor(curve: PoseidonCurve) {
        const contracts = await networkHelpers.loadFixture(deployBothStatesFixture);
        const [oracle] = await ethers.getSigners();
        const genesisUtils = await ethers.deployContract("GenesisUtilsWrapper");
        const domain = CURVES[curve].crossChainProofDomain;
        const timestamp = BigInt(await networkHelpers.time.latest());
        const global = { timestamp, idType: REMOTE_ID_TYPE, root: 123n, replacedAtTimestamp: 0n };
        const identity = {
          timestamp,
          id: await genesisUtils.calcOnchainIdFromAddress(REMOTE_ID_TYPE, oracle.address),
          state: 456n,
          replacedAtTimestamp: 0n,
        };

        const curves = {
          bn128: { state: contracts.state, validator: contracts.validator },
          bls12381: { state: contracts.stateBls, validator: contracts.validatorBls },
        };
        return {
          own: curves[curve],
          other: curves[curve === "bn128" ? "bls12381" : "bn128"],
          global,
          identity,
          globalProof: await packGlobalStateUpdateWithSignature(
            global,
            oracle,
            false,
            false,
            domain,
          ),
          identityProof: await packIdentityStateUpdateWithSignature(
            identity,
            oracle,
            false,
            false,
            domain,
          ),
        };
      }

      for (const curve of ["bn128", "bls12381"] as const) {
        it(`only the ${curve} validator accepts a ${curve} signature`, async () => {
          const { own, other, global, identity, globalProof, identityProof } =
            await signedFor(curve);

          expect((await own.validator.processGlobalStateProof(globalProof)).root).to.equal(
            global.root,
          );
          expect((await own.validator.processIdentityStateProof(identityProof)).state).to.equal(
            identity.state,
          );
          await expect(
            other.validator.processGlobalStateProof(globalProof),
          ).to.be.revertedWithCustomError(other.validator, "GlobalStateProofSigningAddressInvalid");
          await expect(
            other.validator.processIdentityStateProof(identityProof),
          ).to.be.revertedWithCustomError(
            other.validator,
            "IdentityStateProofSigningAddressInvalid",
          );
        });

        it(`only the ${curve} State caches a ${curve} cross-chain proof`, async () => {
          const { own, other, global, identity, globalProof, identityProof } =
            await signedFor(curve);
          const proofs = [
            { proofType: "globalStateProof", proof: globalProof },
            { proofType: "stateProof", proof: identityProof },
          ];

          await expect(
            other.state.processCrossChainProofs(packCrossChainProofs([proofs[0]])),
          ).to.be.revertedWithCustomError(other.validator, "GlobalStateProofSigningAddressInvalid");
          await expect(
            other.state.processCrossChainProofs(packCrossChainProofs([proofs[1]])),
          ).to.be.revertedWithCustomError(
            other.validator,
            "IdentityStateProofSigningAddressInvalid",
          );
          await own.state.processCrossChainProofs(packCrossChainProofs(proofs));

          expect(await own.state.getGistRootReplacedAt(global.idType, global.root)).to.equal(
            global.timestamp,
          );
          expect(await own.state.getStateReplacedAt(identity.id, identity.state)).to.equal(
            identity.timestamp,
          );
          await expect(
            other.state.getGistRootReplacedAt(global.idType, global.root),
          ).to.be.revertedWith("Cross-chain GIST root not found");
          await expect(
            other.state.getStateReplacedAt(identity.id, identity.state),
          ).to.be.revertedWith("Cross-chain state not found");
        });
      }
    });
  });

  describe("ignition/modules deployment on top of existing libraries", () => {
    async function deployStateBlsAtFixture() {
      const [owner] = await ethers.getSigners();
      const oracleSigningAddress = chainIdInfoMap.get(await getChainId())?.oracleSigningAddress;

      const poseidon1 = (await ignition.deploy(PoseidonBls1Module)).poseidon.target as string;
      const poseidon2 = (await ignition.deploy(PoseidonBls2Module)).poseidon.target as string;
      const poseidon3 = (await ignition.deploy(PoseidonBls3Module)).poseidon.target as string;
      const { smtLib } = await ignition.deploy(SmtLibBlsModule, {
        parameters: {
          PoseidonBls2AtModule: { contractAddress: poseidon2 },
          PoseidonBls3AtModule: { contractAddress: poseidon3 },
        },
      });
      const { create2AddressAnchor } = await ignition.deploy(Create2AddressAnchorModule);

      const parameters: any = {
        Create2AddressAnchorAtModule: { contractAddress: create2AddressAnchor.target },
        StateBlsProxyFirstImplementationModule: { proxyAdminOwner: owner.address },
        CrossChainProofValidatorBlsModule: { oracleSigningAddress },
        PoseidonBls1AtModule: { contractAddress: poseidon1 },
        SmtLibBlsAtModule: { contractAddress: smtLib.target },
      };
      const first = await ignition.deploy(StateBlsProxyModule, { parameters });
      const verifierBls = first.groth16Verifier.target as string;
      const validatorBls = first.crossChainProofValidator.target as string;
      // The chain's parameter files also name the BN254 validator, which StateBls must not take.
      const { crossChainProofValidator: validatorBn128 } = await ignition.deploy(
        CrossChainProofValidatorModule,
        { parameters: { CrossChainProofValidatorModule: { oracleSigningAddress } } as any },
      );

      Object.assign(parameters, {
        StateBlsAtModule: {
          proxyAddress: first.proxy.target,
          proxyAdminAddress: first.proxyAdmin.target,
        },
        StateBlsNewImplementationAtModule: { contractAddress: first.newImplementation.target },
        Groth16VerifierStateTransitionV4AtModule: { contractAddress: verifierBls },
        CrossChainProofValidatorBlsAtModule: { contractAddress: validatorBls },
        CrossChainProofValidatorAtModule: { contractAddress: validatorBn128.target },
        StateLibAtModule: { contractAddress: first.stateLib.target },
        StateBlsProxyFinalImplementationModule: { defaultIdType: ID_TYPE },
      });
      const { state } = await ignition.deploy(StateBlsUpgradeModule, { parameters });

      const [identity] = await identities(1);
      return { state, identity, verifierBls, validatorBls };
    }

    it("upgrades the proxy to a State with a BLS12-381 GIST", async () => {
      const { state, identity } = await networkHelpers.loadFixture(deployStateBlsAtFixture);

      await transit(state, identity);

      expect(await state.getGISTRoot()).to.equal(gistRoot.bls12381([identity]));
    });

    it("keeps the BLS12-381 cross-chain validator through the upgrade", async () => {
      const { state, validatorBls } = await networkHelpers.loadFixture(deployStateBlsAtFixture);

      expect(await state.getCrossChainProofValidator()).to.equal(validatorBls);
      const validator = await ethers.getContractAt("CrossChainProofValidator", validatorBls);
      expect((await validator.eip712Domain()).name).to.equal(
        CURVES.bls12381.crossChainProofDomain.name,
      );
    });

    it("sets the BLS12-381 verifier after the upgrade", async () => {
      const { state, verifierBls } = await networkHelpers.loadFixture(deployStateBlsAtFixture);

      expect(await state.getVerifierBls()).to.equal(verifierBls);
      await expectStateTransitionV4(verifierBls);
    });
  });

  describe("ZK state transition", () => {
    async function deployStateBlsFixture() {
      const oracleSigningAddress = chainIdInfoMap.get(await getChainId())?.oracleSigningAddress;
      const { state, groth16Verifier } = await ignition.deploy(StateBlsModule, {
        parameters: {
          CrossChainProofValidatorBlsModule: { oracleSigningAddress: oracleSigningAddress! },
          StateBlsProxyModule: { defaultIdType: ID_TYPE },
        },
      });
      await state.setSupportedIdType(ZK_ID_TYPE, true);
      return { state, verifierV4: groth16Verifier };
    }

    async function deployWithStubVerifierFixture() {
      const { state } = await networkHelpers.loadFixture(deployStateBlsFixture);
      const stub = await ethers.deployContract("Groth16VerifierBlsStub");
      await state.setVerifierBls(stub.target);
      return { state, stub };
    }

    function transitBls(
      state: any,
      [id, oldState, newState, isOldStateGenesis]: [bigint, bigint, bigint, boolean],
      proof: { a: any; b: any; c: any } = PROOF,
    ) {
      const { a, b, c } = proof;
      return state[TRANSIT_BLS](id, oldState, newState, isOldStateGenesis, a, b, c);
    }

    async function expectNothingRecorded(state: any, id = ZK_ID) {
      expect(await state.idExists(id)).to.equal(false);
      expect(await state.getGISTRoot()).to.equal(0n);
    }

    it("records each new state in the state history and the GIST", async () => {
      const { state } = await networkHelpers.loadFixture(deployWithStubVerifierFixture);

      await transitBls(state, [ZK_ID, 11n, 22n, true]);
      await transitBls(state, [ZK_ID, 22n, 33n, false]);

      const history = await state.getStateInfoHistoryById(ZK_ID, 0, 3);
      expect(history.map((info: any) => info.state)).to.deep.equal([11n, 22n, 33n]);
      expect(await state.getStateInfoHistoryLengthById(ZK_ID)).to.equal(3n);
      const proof = await state.getGISTProof(ZK_ID);
      expect(proof.existence).to.equal(true);
      expect(proof.value).to.equal(33n);
      expect(proof.root).to.equal(await state.getGISTRoot());
      expect(proof.root).to.equal(gistRoot.bls12381([{ id: ZK_ID, state: 33n }]));
    });

    it("gives the verifier the proof and [id, oldState, newState, isOldStateGenesis]", async () => {
      const { state, stub } = await networkHelpers.loadFixture(deployWithStubVerifierFixture);
      const { a, b, c } = PROOF;

      await stub.stub_expectCall(a, b, c, [ZK_ID, 11n, 22n, 1n]);
      await transitBls(state, [ZK_ID, 11n, 22n, true]);
      await stub.stub_expectCall(a, b, c, [ZK_ID, 22n, 33n, 0n]);
      await transitBls(state, [ZK_ID, 22n, 33n, false]);

      expect(await state.stateExists(ZK_ID, 33n)).to.equal(true);
    });

    it("records nothing when the verifier rejects the proof", async () => {
      const { state, stub } = await networkHelpers.loadFixture(deployWithStubVerifierFixture);
      await stub.stub_setVerifyResult(false);

      await expect(transitBls(state, [ZK_ID, 11n, 22n, true])).to.be.revertedWith(INVALID_PROOF);
      await expectNothingRecorded(state);
    });

    it("rejects the BN254 transitState even with a verifier that accepts anything", async () => {
      const { state } = await networkHelpers.loadFixture(deployWithStubVerifierFixture);
      const bn254Stub = await ethers.deployContract("Groth16VerifierStub");
      await state.setVerifier(bn254Stub.target);
      const pair = [0n, 0n];

      await expect(
        state[TRANSIT_BN254](ZK_ID, 11n, 22n, true, pair, [pair, pair], pair),
      ).to.be.revertedWith("BN254 state transition is not supported");
      await expectNothingRecorded(state);
    });

    it("rejects Ethereum-based identities", async () => {
      const { state } = await networkHelpers.loadFixture(deployWithStubVerifierFixture);
      const [{ id }] = await identities(1);

      await expect(transitBls(state, [id, 11n, 22n, true])).to.be.revertedWith(
        "ZK state transition is not allowed for Ethereum-based identities",
      );
      await expectNothingRecorded(state, id);
    });

    it("rejects identities with an unsupported id type", async () => {
      const { state } = await networkHelpers.loadFixture(deployWithStubVerifierFixture);
      await state.setSupportedIdType(ZK_ID_TYPE, false);

      await expect(transitBls(state, [ZK_ID, 11n, 22n, true])).to.be.revertedWith(
        "id type is not supported",
      );
    });

    it("rejects transitions while the BLS verifier is unset", async () => {
      const { state } = await networkHelpers.loadFixture(deployStateBlsFixture);
      await state.setVerifierBls(ethers.ZeroAddress);

      await expect(transitBls(state, [ZK_ID, 11n, 22n, true])).to.be.revertedWith(
        "BLS verifier is not set",
      );
    });

    it("lets only the owner set the BLS verifier", async () => {
      const { state, verifierV4 } = await networkHelpers.loadFixture(deployStateBlsFixture);
      const [, stranger] = await ethers.getSigners();

      await expect(state.connect(stranger).setVerifierBls(stranger.address))
        .to.be.revertedWithCustomError(state, "OwnableUnauthorizedAccount")
        .withArgs(stranger.address);
      expect(await state.getVerifierBls()).to.equal(verifierV4.target);
    });

    // There is no BLS12-381 state transition proof to test acceptance with. The AuthV4 proof has
    // valid curve points for another circuit, so it reaches the pairing check and fails there.
    const { pi_a, pi_b, pi_c } = prepareInputsBls(authV4Json);
    for (const [name, proof] of [
      ["a proof of another circuit", { a: pi_a, b: pi_b, c: pi_c }],
      ["words that are not curve points", PROOF],
    ] as const) {
      it(`Groth16VerifierStateTransitionV4 rejects ${name}`, async () => {
        const { state, verifierV4 } = await networkHelpers.loadFixture(deployStateBlsFixture);
        const { a, b, c } = proof;

        expect(await verifierV4.verifyProof(a, b, c, [ZK_ID, 11n, 22n, 1n])).to.equal(false);
        await expect(transitBls(state, [ZK_ID, 11n, 22n, true], proof)).to.be.revertedWith(
          INVALID_PROOF,
        );
        await expectNothingRecorded(state);
      });
    }
  });
});
