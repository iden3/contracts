import { expect } from "chai";
import { network } from "hardhat";
import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import { buildPoseidonOpt } from "circomlibjs";
import { chainIdInfoMap, SMT_MAX_DEPTH } from "../../helpers/constants";
import { getChainId } from "../../helpers/helperUtils";
import { publishStateWithStubProof } from "../utils/state-utils";
import StateModule, {
  StateBlsModule,
} from "../../ignition/modules/deployEverythingBasicStrategy/state";
import { PoseidonCurve } from "../../ignition/modules/curves";
import {
  PoseidonBls1Module,
  PoseidonBls2Module,
  PoseidonBls3Module,
  SmtLibBlsModule,
} from "../../ignition/modules/libraries";
import {
  StateBlsModule as StateBlsUpgradeModule,
  StateBlsProxyModule,
} from "../../ignition/modules/state";
import Create2AddressAnchorModule from "../../ignition/modules/create2AddressAnchor";

const { ethers, networkHelpers, ignition } = await network.connect();

const ID_TYPE = "0x0112";
// Has no code, so State.transitState reverts: there is no verifier for BLS12-381 state transitions.
const NO_VERIFIER = "0x000000000000000000000000000000000000dEaD";

const BothStatesModule = buildModule("BothStatesModule", (m) => {
  const bn128 = m.useModule(StateModule);
  const bls = m.useModule(StateBlsModule);
  return {
    state: bn128.state,
    stateLib: bn128.stateLib,
    stateBls: bls.state,
    stateLibBls: bls.stateLib,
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

describe("State relinked to BLS12-381 Poseidon", () => {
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
          StateProxyModule: { defaultIdType: ID_TYPE },
          StateBlsProxyModule: { defaultIdType: ID_TYPE },
          StateBlsTransitionVerifierAtModule: { contractAddress: NO_VERIFIER },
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

    it("rejects ZK state transitions when the BLS State has no verifier", async () => {
      const { stateBls } = await networkHelpers.loadFixture(deployBothStatesFixture);
      // A non Ethereum-based identity, the kind that transits with a ZK proof.
      const id = 27421469027114773745011513799725419039783723398312596785118397457757012226n;
      await stateBls.setSupportedIdType("0x0100", true);

      await expect(
        publishStateWithStubProof(ethers, stateBls, {
          id,
          oldState: 1n,
          newState: 2n,
          isOldStateGenesis: true,
        }),
      ).to.be.revert(ethers);
      expect(await stateBls.idExists(id)).to.equal(false);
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
        CrossChainProofValidatorModule: { oracleSigningAddress },
        PoseidonBls1AtModule: { contractAddress: poseidon1 },
        SmtLibBlsAtModule: { contractAddress: smtLib.target },
        StateBlsTransitionVerifierAtModule: { contractAddress: NO_VERIFIER },
      };
      const first = await ignition.deploy(StateBlsProxyModule, { parameters });

      Object.assign(parameters, {
        StateBlsAtModule: {
          proxyAddress: first.proxy.target,
          proxyAdminAddress: first.proxyAdmin.target,
        },
        StateBlsNewImplementationAtModule: { contractAddress: first.newImplementation.target },
        CrossChainProofValidatorAtModule: {
          contractAddress: first.crossChainProofValidator.target,
        },
        StateLibAtModule: { contractAddress: first.stateLib.target },
        StateBlsProxyFinalImplementationModule: { defaultIdType: ID_TYPE },
      });
      const { state } = await ignition.deploy(StateBlsUpgradeModule, { parameters });

      const [identity] = await identities(1);
      return { state, identity };
    }

    it("upgrades the proxy to a State with a BLS12-381 GIST", async () => {
      const { state, identity } = await networkHelpers.loadFixture(deployStateBlsAtFixture);

      await transit(state, identity);

      expect(await state.getGISTRoot()).to.equal(gistRoot.bls12381([identity]));
    });
  });
});
