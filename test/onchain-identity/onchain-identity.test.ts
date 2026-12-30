import { expect } from "chai";
import { buildPoseidonOpt } from "circomlibjs";
import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import { getChainId } from "../../helpers/helperUtils";
import { chainIdInfoMap } from "../../helpers/constants";
import { network } from "hardhat";
import IdentityExampleModule, {
  identityExampleModules,
} from "../../ignition/modules/deployEverythingBasicStrategy/identityExample";
import { stateModules } from "../../ignition/modules/deployEverythingBasicStrategy/state";
import { CURVES, mapCurves, type PoseidonCurve } from "../../ignition/modules/curves";
import { smtReference } from "../utils/smt-reference";
import { GenesisUtilsWrapperModule } from "../../ignition/modules/deployEverythingBasicStrategy/testHelpers";

const { ignition } = await network.connect();

async function deploy(module: any): Promise<any> {
  const chainId = await getChainId();
  const oracleSigningAddress = chainIdInfoMap.get(chainId)?.oracleSigningAddress;

  const parameters: any = {};
  for (const { infix } of Object.values(CURVES)) {
    parameters[`CrossChainProofValidator${infix}Module`] = { oracleSigningAddress };
    parameters[`State${infix}ProxyModule`] = { defaultIdType: "0x0112" };
    parameters[`IdentityExample${infix}ProxyModule`] = { defaultIdType: "0x0112" };
  }

  return ignition.deploy(module, { parameters });
}

// The identity with the State of every curve next to it. Ignition deploys a module once per
// deployment, so these are the very States the identity could have been wired to.
const identityWithStatesModules = mapCurves(({ curve, infix }) =>
  buildModule(`IdentityExample${infix}WithStatesModule`, (m) => {
    const { identityExample } = m.useModule(identityExampleModules[curve]);
    const states = mapCurves((spec) => m.useModule(stateModules[spec.curve]).state);
    return { identityExample, ...states };
  }),
);

// IdentityLib builds its trees this deep, so its proofs carry this many siblings.
const IDENTITY_SMT_DEPTH = 40;

// What an identity's trees and state have to hold, worked out off chain for a curve. The rest of
// what these tests compare comes from the identity itself, so only this tells Poseidons apart.
async function identityReference(curve: PoseidonCurve) {
  const tree = () => smtReference(curve, IDENTITY_SMT_DEPTH);
  const [claims, revocations, roots] = await Promise.all([tree(), tree(), tree()]);
  const poseidon = await buildPoseidonOpt(curve);
  const hash = (inputs: bigint[]): bigint => poseidon.F.toObject(poseidon(inputs));

  return {
    claims,
    revocations,
    roots,
    hash,
    // A transition puts a changed claims root into the roots tree.
    recordClaimsRoot: () => roots.add(claims.root(), 0n),
    stateInfo() {
      const claimsRoot = claims.root();
      const revocationsRoot = revocations.root();
      const rootsRoot = roots.root();
      const state = hash([claimsRoot, revocationsRoot, rootsRoot]);
      return { state, claimsRoot, revocationsRoot, rootsRoot };
    },
  };
}

// Runs a block once per curve. A case that asserts no hash stays green with the BLS identity linked
// to the BN254 Poseidon, so a second curve adds nothing to it: those are declared with itOnBn128.
function describeEachCurve(
  title: string,
  block: (
    this: Mocha.Suite,
    curve: PoseidonCurve,
    itOnBn128: (name: string, fn: Mocha.AsyncFunc) => void,
  ) => void,
) {
  for (const { curve } of Object.values(CURVES)) {
    const itOnBn128 = (name: string, fn: Mocha.AsyncFunc) => {
      if (curve === "bn128") it(name, fn);
    };
    describe(`${title} (${curve})`, function () {
      block.call(this, curve, itOnBn128);
    });
  }
}

describeEachCurve("Next tests reproduce identity life cycle", function (curve, itOnBn128) {
  this.timeout(10000);

  let identity;
  let latestSavedState;
  let latestComputedState;
  let identityId;
  let states;
  let reference;

  before(async function () {
    const { identityExample, ...deployedStates } = await deploy(identityWithStatesModules[curve]);

    identity = identityExample;
    states = deployedStates;
    reference = await identityReference(curve);
    const guWrpr = (await deploy(GenesisUtilsWrapperModule)).genesisUtilsWrapper;
    identityId = await guWrpr.calcOnchainIdFromAddress(
      await states[curve].getDefaultIdType(),
      await identity.getAddress(),
    );
  });

  describe("create identity", function () {
    itOnBn128("deploy state and identity", async function () {
      expect(await identity.getIsOldStateGenesis()).to.be.equal(true);
    });

    itOnBn128("validate identity's id", async function () {
      const id = await identity.getId();
      expect(id).to.be.equal(identityId);
    });
  });

  describe("validate initial identity", function () {
    let initialClaimTreeRoot, initialRevocationTreeRoot, initialRootOfRootsTreeRoot: any;
    before(async function () {
      initialClaimTreeRoot = await identity.getClaimsTreeRoot();
      initialRevocationTreeRoot = await identity.getRevocationsTreeRoot();
      initialRootOfRootsTreeRoot = await identity.getRootsTreeRoot();
    });

    itOnBn128("trees should be empty", async function () {
      expect(initialClaimTreeRoot).be.equal(0);
      expect(initialRevocationTreeRoot).to.be.equal(0);
      expect(initialRootOfRootsTreeRoot).to.be.equal(0);
    });

    itOnBn128("last roots should be empty", async function () {
      const lastClaimTreeRoot = await identity.getLatestPublishedClaimsRoot();
      const lastRevocationTreeRoot = await identity.getLatestPublishedRevocationsRoot();
      const lastRootOfRootsTreeRoot = await identity.getLatestPublishedRootsRoot();

      expect(lastClaimTreeRoot).to.be.equal(initialClaimTreeRoot);
      expect(lastRevocationTreeRoot).to.be.equal(0);
      expect(lastRootOfRootsTreeRoot).to.be.equal(0);
    });
    itOnBn128(
      "since the identity did not perform the transition - the isGenesis flag should be true",
      async function () {
        const isOldStateGenesis = await identity.getIsOldStateGenesis();
        expect(isOldStateGenesis).to.be.true;
      },
    );
    itOnBn128("latest identity state should be empty", async function () {
      latestSavedState = await identity.getLatestPublishedState();
      expect(latestSavedState).to.be.equal(0);
    });
    itOnBn128("getClaimProofWithStateInfo should return non-existence proof", async function () {
      const proof = await identity.getClaimProofWithStateInfo(1);
      expect(proof[0].existence).to.be.false;
    });
    itOnBn128(
      "getRevocationProofWithStateInfo should return non-existence proof",
      async function () {
        const proof = await identity.getRevocationProofWithStateInfo(1);
        expect(proof[0].existence).to.be.false;
      },
    );
    itOnBn128("getRootProofWithStateInfo should return non-existence proof", async function () {
      const proof = await identity.getRootProofWithStateInfo(1);
      expect(proof[0].existence).to.be.false;
    });
  });

  describe("add claim", function () {
    let initialClaimTreeRoot,
      initialRevocationTreeRoot,
      initialRootOfRootsTreeRoot,
      lastClaimTreeRoot,
      lastRevocationTreeRoot,
      lastRootOfRootsTreeRoot;

    before(async function () {
      initialClaimTreeRoot = await identity.getClaimsTreeRoot();
      initialRevocationTreeRoot = await identity.getRevocationsTreeRoot();
      initialRootOfRootsTreeRoot = await identity.getRootsTreeRoot();

      lastClaimTreeRoot = await identity.getLatestPublishedClaimsRoot();
      lastRevocationTreeRoot = await identity.getLatestPublishedRevocationsRoot();
      lastRootOfRootsTreeRoot = await identity.getLatestPublishedRootsRoot();
      await identity.addClaimHash(1, 2);
      await reference.claims.add(1n, 2n);
    });

    itOnBn128("we should not have proof about claim existing but not published", async function () {
      const proof = await identity.getClaimProof(1);
      expect(proof).to.be.not.null;
      expect(proof.existence).to.be.false;
    });

    it("after insert identity should update only claims tree root", async function () {
      const afterInsertClaimTreeRoot = await identity.getClaimsTreeRoot();
      expect(afterInsertClaimTreeRoot).to.be.not.equal(initialClaimTreeRoot);
      expect(afterInsertClaimTreeRoot).to.be.equal(reference.claims.root());
    });

    itOnBn128("another trees should be empty", async function () {
      const afterInsertRevocationTreeRoot = await identity.getRevocationsTreeRoot();
      const afterInsertRootOfRootsTreeRoot = await identity.getRootsTreeRoot();

      expect(afterInsertRevocationTreeRoot).to.be.equal(initialRevocationTreeRoot);
      expect(afterInsertRootOfRootsTreeRoot).to.be.equal(initialRootOfRootsTreeRoot);
    });

    itOnBn128("latest roots should't be change", async function () {
      const afterInsertLastClaimTreeRoot = await identity.getLatestPublishedClaimsRoot();
      const afterInsertLastRevocationTreeRoot = await identity.getLatestPublishedRevocationsRoot();
      const afterInsertLastRootOfRootsTreeRoot = await identity.getLatestPublishedRootsRoot();
      expect(afterInsertLastClaimTreeRoot).to.be.equal(lastClaimTreeRoot);
      expect(afterInsertLastRevocationTreeRoot).to.be.equal(lastRevocationTreeRoot);
      expect(afterInsertLastRootOfRootsTreeRoot).to.be.equal(lastRootOfRootsTreeRoot);
    });

    it("computes state should be different from latest saved state", async function () {
      latestComputedState = await identity.calcIdentityState();
      latestSavedState = await identity.getLatestPublishedState();
      expect(latestComputedState).to.be.not.equal(latestSavedState);
      expect(latestComputedState).to.be.equal(reference.stateInfo().state);
    });
  });

  describe("make transition", function () {
    let beforeTransitionClaimTreeRoot,
      beforeTransitionRevocationTreeRoot,
      beforeTransitionRootOfRootsTreeRoot;

    before(async function () {
      beforeTransitionClaimTreeRoot = await identity.getLatestPublishedClaimsRoot();
      beforeTransitionRevocationTreeRoot = await identity.getLatestPublishedRevocationsRoot();
      beforeTransitionRootOfRootsTreeRoot = await identity.getLatestPublishedRootsRoot();
      await identity.transitState();
      await reference.recordClaimsRoot();
    });

    it("we should have proof about claim existing if published", async function () {
      const proof = await identity.getClaimProof(1);
      expect(proof).to.be.not.null;
      expect(proof.existence).to.be.true;
      expect(proof.toObject(true)).to.deep.equal(await reference.claims.proof(1n));
    });

    it("latest roots for ClaimsTree and RootOfRoots should be updated", async function () {
      const afterTransitionClaimTreeRoot = await identity.getLatestPublishedClaimsRoot();
      expect(afterTransitionClaimTreeRoot).to.be.not.equal(beforeTransitionClaimTreeRoot);
      expect(afterTransitionClaimTreeRoot).to.be.equal(reference.claims.root());
    });
    itOnBn128("Revocation root should be empty", async function () {
      const afterTransitionRevocationTreeRoot = await identity.getLatestPublishedRevocationsRoot();
      expect(afterTransitionRevocationTreeRoot).to.be.equal(0);
      expect(afterTransitionRevocationTreeRoot).to.be.equal(beforeTransitionRevocationTreeRoot);
    });

    it("Root of roots and claims root should be updated", async function () {
      const afterTranstionLatestSavedState = await identity.getLatestPublishedState();
      const afterTransitionRootOfRootsTreeRoot = await identity.getLatestPublishedRootsRoot();

      expect(afterTransitionRootOfRootsTreeRoot).to.be.not.equal(0);
      expect(afterTransitionRootOfRootsTreeRoot).to.be.not.equal(
        beforeTransitionRootOfRootsTreeRoot,
      );
      expect(latestSavedState).to.be.not.equal(afterTranstionLatestSavedState);
      latestSavedState = afterTranstionLatestSavedState;
      expect(afterTransitionRootOfRootsTreeRoot).to.be.equal(reference.roots.root());
    });
    it("calculatet and saved status should be same", async function () {
      latestComputedState = await identity.calcIdentityState();
      expect(latestComputedState).to.be.equal(latestSavedState);
      expect(latestComputedState).to.be.equal(reference.stateInfo().state);
    });

    it("claim proof must exist after publishing and StateInfo should be latest", async function () {
      const latestState = await identity.getLatestPublishedState();
      const latestClaimTreeRoot = await identity.getLatestPublishedClaimsRoot();
      const latestRevocationTreeRoot = await identity.getLatestPublishedRevocationsRoot();
      const latestTransitionRootOfRootsTreeRoot = await identity.getLatestPublishedRootsRoot();

      const claimProof = await identity.getClaimProofWithStateInfo(1);
      expect(claimProof[0].existence).to.be.true;
      expect(claimProof[1].state).to.be.equal(latestState);
      expect(claimProof[1].claimsRoot).to.be.equal(latestClaimTreeRoot);
      expect(claimProof[1].revocationsRoot).to.be.equal(latestRevocationTreeRoot);
      expect(claimProof[1].rootsRoot).to.be.equal(latestTransitionRootOfRootsTreeRoot);
      expect(claimProof[0].toObject(true)).to.deep.equal(await reference.claims.proof(1n));
      expect(claimProof[1].toObject()).to.deep.equal(reference.stateInfo());
    });

    it("should publish the state to the State of its curve only", async function () {
      const { [curve]: ownState, ...otherStates } = states;

      const published = await ownState.getStateInfoById(identityId);
      expect(published.state).to.be.equal(reference.stateInfo().state);
      for (const otherState of Object.values(otherStates)) {
        expect(await otherState.idExists(identityId)).to.be.false;
      }
    });
  });

  describe("revoke state", function () {
    let beforeRevocationClaimTreeRoot,
      beforeRevocationRevocationTreeRoot,
      beforeRevocationRootOfRootsTreeRoot;

    before(async function () {
      beforeRevocationClaimTreeRoot = await identity.getLatestPublishedClaimsRoot();
      beforeRevocationRevocationTreeRoot = await identity.getLatestPublishedRevocationsRoot();
      beforeRevocationRootOfRootsTreeRoot = await identity.getLatestPublishedRootsRoot();
      await identity.revokeClaim(1);
      await reference.revocations.add(1n, 0n);
    });

    it("revoked index should not exists in Revocation tree if not published", async function () {
      const proof = await identity.getRevocationProof(1);
      expect(proof).to.be.not.null;
      expect(proof.existence).to.be.false;
      expect(await identity.getRevocationsTreeRoot()).to.be.equal(reference.revocations.root());
    });

    itOnBn128("transit of revocation tree shouldn't update root of roots tree", async function () {
      const beforeRevocationRootOfRootsTreeRoot =
        await identity.getLatestPublishedRevocationsRoot();
      expect(beforeRevocationRootOfRootsTreeRoot).to.be.equal(beforeRevocationRevocationTreeRoot);
    });

    itOnBn128("Root of Roots and Claims Root should be changed", async function () {
      const afterRevocationClaimTreeRoot = await identity.getLatestPublishedClaimsRoot();
      const afterRevocationRootOfRootsTreeRoot = await identity.getLatestPublishedRootsRoot();

      expect(afterRevocationClaimTreeRoot).to.be.equal(beforeRevocationClaimTreeRoot);
      expect(afterRevocationRootOfRootsTreeRoot).to.be.equal(beforeRevocationRootOfRootsTreeRoot);
    });
  });

  describe("make transition after revocation", function () {
    let beforeTransitionLatestSavedState;

    before(async function () {
      beforeTransitionLatestSavedState = await identity.getLatestPublishedState();
      await identity.transitState();
    });

    it("revoked index should exists in Revocation tree if published", async function () {
      const proof = await identity.getRevocationProof(1);
      expect(proof).to.be.not.null;
      expect(proof.existence).to.be.true;
      expect(proof.toObject(true)).to.deep.equal(await reference.revocations.proof(1n));
    });

    it("state should be updated", async function () {
      const afterTransitionLatestSavedState = await identity.getLatestPublishedState();
      expect(beforeTransitionLatestSavedState).to.be.not.equal(afterTransitionLatestSavedState);
      expect(afterTransitionLatestSavedState).to.be.equal(reference.stateInfo().state);
    });

    it("revocation proof must exist after publishing and StateInfo should be latest", async function () {
      const latestState = await identity.getLatestPublishedState();
      const latestClaimTreeRoot = await identity.getLatestPublishedClaimsRoot();
      const latestRevocationTreeRoot = await identity.getLatestPublishedRevocationsRoot();
      const latestTransitionRootOfRootsTreeRoot = await identity.getLatestPublishedRootsRoot();

      const revocationProof = await identity.getRevocationProofWithStateInfo(1);
      expect(revocationProof[0].existence).to.be.true;
      expect(revocationProof[1].state).to.be.equal(latestState);
      expect(revocationProof[1].claimsRoot).to.be.equal(latestClaimTreeRoot);
      expect(revocationProof[1].revocationsRoot).to.be.equal(latestRevocationTreeRoot);
      expect(revocationProof[1].rootsRoot).to.be.equal(latestTransitionRootOfRootsTreeRoot);
      expect(revocationProof[0].toObject(true)).to.deep.equal(
        await reference.revocations.proof(1n),
      );
      expect(revocationProof[1].toObject()).to.deep.equal(reference.stateInfo());
    });
  });
});

describeEachCurve("Claims tree proofs", (curve) => {
  let identity;
  let targetRoot;
  let reference;

  before(async function () {
    const { identityExample } = await deploy(identityExampleModules[curve]);

    identity = identityExample;
    reference = await identityReference(curve);
  });

  it("Insert new claim and generate proof", async function () {
    await identity.addClaimHash(1, 2);
    await reference.claims.add(1n, 2n);
    // We should take the latest root of the tree but getClaimProof()
    // will not return the latest root if it is not published
    // So we need to use getClaimProofByRoot() with the latest root
    targetRoot = await identity.getClaimsTreeRoot();
    const proof = await identity.getClaimProofByRoot(1, targetRoot);
    expect(proof.root).to.be.equal(targetRoot);
    expect(proof.existence).to.be.true;
    expect(proof.index).to.be.equal(1);
    expect(proof.value).to.be.equal(2);
    expect(proof.auxExistence).to.be.false;
    expect(proof.auxIndex).to.be.equal(0);
    expect(proof.auxValue).to.be.equal(0);
    expect(targetRoot).to.be.equal(reference.claims.root());
  });

  it("Get proof for claim by root", async function () {
    await identity.addClaimHash(2, 2);
    await reference.claims.add(2n, 2n);

    // using not latest Root
    let proof = await identity.getClaimProofByRoot(2, targetRoot);
    expect(proof.root).to.be.equal(targetRoot);
    expect(proof.existence).to.be.false;

    // update latest root
    targetRoot = await identity.getClaimsTreeRoot();
    proof = await identity.getClaimProofByRoot(2, targetRoot);
    expect(proof.root).to.be.equal(targetRoot);
    expect(proof.existence).to.be.true;
    expect(proof.index).to.be.equal(2);
    expect(proof.value).to.be.equal(2);
    expect(proof.auxExistence).to.be.false;
    expect(proof.auxIndex).to.be.equal(0);
    expect(proof.auxValue).to.be.equal(0);
    expect(proof.toObject(true)).to.deep.equal(await reference.claims.proof(2n));
  });

  it("Insert full claim and generate proof by the hashes of its halves", async function () {
    const claim = [1n, 2n, 3n, 4n, 5n, 6n, 7n, 8n];
    const hashIndex = reference.hash(claim.slice(0, 4));
    const hashValue = reference.hash(claim.slice(4));

    await identity.addClaim(claim);
    await reference.claims.add(hashIndex, hashValue);

    const proof = await identity.getClaimProofByRoot(hashIndex, await identity.getClaimsTreeRoot());
    expect(proof.toObject(true)).to.deep.equal(await reference.claims.proof(hashIndex));
  });
});

describeEachCurve("Revocation tree proofs", (curve) => {
  let identity;
  let targetRoot;
  let reference;

  before(async function () {
    const { identityExample } = await deploy(identityExampleModules[curve]);

    identity = identityExample;
    reference = await identityReference(curve);
  });

  it("Insert new record to revocation tree and generate proof", async function () {
    await identity.revokeClaim(1);
    await reference.revocations.add(1n, 0n);
    // We should take the latest root of the tree but getRevocationProof()
    // will not return the latest root if it is not published
    // So we need to use getRevocationProofByRoot() with the latest root
    targetRoot = await identity.getRevocationsTreeRoot();
    const proof = await identity.getRevocationProofByRoot(1, targetRoot);
    expect(proof.root).to.be.equal(targetRoot);
    expect(proof.existence).to.be.true;
    expect(proof.index).to.be.equal(1);
    expect(proof.value).to.be.equal(0);
    expect(proof.auxExistence).to.be.false;
    expect(proof.auxIndex).to.be.equal(0);
    expect(proof.auxValue).to.be.equal(0);
    expect(targetRoot).to.be.equal(reference.revocations.root());
  });

  it("Get proof for revocation by root", async function () {
    await identity.revokeClaim(2);
    await reference.revocations.add(2n, 0n);

    // using not latest revocation root
    let proof = await identity.getRevocationProofByRoot(2, targetRoot);
    expect(proof.root).to.be.equal(targetRoot);
    expect(proof.existence).to.be.false;

    // update latest root
    targetRoot = await identity.getRevocationsTreeRoot();
    proof = await identity.getRevocationProofByRoot(2, targetRoot);
    expect(proof.root).to.be.equal(targetRoot);
    expect(proof.existence).to.be.true;
    expect(proof.index).to.be.equal(2);
    expect(proof.value).to.be.equal(0);
    expect(proof.auxExistence).to.be.false;
    expect(proof.auxIndex).to.be.equal(0);
    expect(proof.auxValue).to.be.equal(0);
    expect(proof.toObject(true)).to.deep.equal(await reference.revocations.proof(2n));
  });
});

describeEachCurve("Root of roots tree proofs", (curve, itOnBn128) => {
  let identity;
  let identityLib;
  let latestRootOfRoots;
  let reference;

  before(async function () {
    const { identityExample, identityLib: identityLibContract } = await deploy(
      identityExampleModules[curve],
    );

    identity = identityExample;
    identityLib = identityLibContract;
    reference = await identityReference(curve);
  });

  describe("Insert two claims and make transtion state", () => {
    before(async function () {
      await identity.addClaimHash(1, 2);
      await identity.addClaimHash(2, 2);
      await identity.transitState();
      await reference.claims.add(1n, 2n);
      await reference.claims.add(2n, 2n);
      await reference.recordClaimsRoot();
    });
    it("Check that root of roots not empty", async function () {
      latestRootOfRoots = await identity.getRootsTreeRoot();
      expect(latestRootOfRoots).to.be.not.equal(0);
      expect(latestRootOfRoots).to.be.equal(reference.roots.root());
    });
  });

  describe("Insert claim with existence hashIndex", () => {
    itOnBn128("Should revert with claim already exists", async function () {
      await expect(identity.addClaimHash(1, 4))
        .to.revertedWithCustomError(identityLib, "ClaimAlreadyExists")
        .withArgs(1);
    });
  });

  describe("Get current Claims tree root and check that is root exists on Root of Roots tree", () => {
    let currentClaimsTreeRoot;
    before(async function () {
      currentClaimsTreeRoot = await identity.getClaimsTreeRoot();
      await identity.addClaimHash(3, 2);
      await identity.transitState();
      await reference.claims.add(3n, 2n);
      await reference.recordClaimsRoot();
    });

    it("Check that Root of Roots tree contains old Claims tee root", async function () {
      const proof = await identity.getRootProof(currentClaimsTreeRoot);
      expect(proof.existence).to.be.true;
      expect(proof.toObject(true)).to.deep.equal(
        await reference.roots.proof(currentClaimsTreeRoot),
      );
    });
  });

  describe("Check historical Claim tree root in claims tree root", () => {
    let currentClaimsTreeRoot, latestRootOfRootsRoot, absenceProof;
    before(async function () {
      latestRootOfRootsRoot = await identity.getLatestPublishedRootsRoot();
      await identity.addClaimHash(4, 2);
      await identity.transitState();
      currentClaimsTreeRoot = await identity.getClaimsTreeRoot();

      await reference.claims.add(4n, 2n);
      // Taken before the new claims root goes in: the earlier root of roots does not hold it.
      absenceProof = await reference.roots.proof(reference.claims.root());
      await reference.recordClaimsRoot();
    });

    it("Check that Root of Roots tree not contains latest claims tree root", async function () {
      const proof = await identity.getRootProofByRoot(currentClaimsTreeRoot, latestRootOfRootsRoot);
      expect(proof.root).to.be.equal(latestRootOfRootsRoot);
      expect(proof.existence).to.be.false;
      expect(proof.toObject(true)).to.deep.equal(absenceProof);
    });

    it("Check that current Root of roots contains latest claims tree root", async function () {
      const proof = await identity.getRootProof(currentClaimsTreeRoot);
      expect(proof.existence).to.be.true;
      expect(proof.toObject(true)).to.deep.equal(
        await reference.roots.proof(currentClaimsTreeRoot),
      );
    });
  });
});

describeEachCurve("Compare historical roots with latest roots from tree", (curve) => {
  let identity;
  let latestState;
  let reference;

  before(async function () {
    const { identityExample } = await deploy(identityExampleModules[curve]);

    identity = identityExample;
  });

  describe("Insert and revoke claims", () => {
    before(async function () {
      await identity.addClaimHash(1, 2);
      await identity.addClaimHash(2, 2);
      await identity.revokeClaim(1);
      await identity.transitState();

      latestState = await identity.getLatestPublishedState();

      reference = await identityReference(curve);
      await reference.claims.add(1n, 2n);
      await reference.claims.add(2n, 2n);
      await reference.revocations.add(1n, 0n);
      await reference.recordClaimsRoot();
    });
    it("Compare latest claims tree root", async function () {
      const latestClaimsTreeRoot = await identity.getClaimsTreeRoot();
      const history = await identity.getRootsByState(latestState);

      expect(latestClaimsTreeRoot).to.be.not.equal(0);
      expect(history.claimsRoot).to.be.equal(reference.claims.root());
      expect(history.claimsRoot).to.be.deep.equal(latestClaimsTreeRoot);
    });
    it("Compare latest revocations tree root", async function () {
      const latestReocationsTreeRoot = await identity.getRevocationsTreeRoot();
      const history = await identity.getRootsByState(latestState);

      expect(latestReocationsTreeRoot).to.be.not.equal(0);
      expect(history.revocationsRoot).to.be.equal(reference.revocations.root());
      expect(history.revocationsRoot).to.be.deep.equal(latestReocationsTreeRoot);
    });
    it("Compare latest roots tree root", async function () {
      const latestRootOfRoots = await identity.getRootsTreeRoot();
      const history = await identity.getRootsByState(latestState);

      expect(latestRootOfRoots).to.be.not.equal(0);
      expect(history.rootsRoot).to.be.equal(reference.roots.root());
      expect(history.rootsRoot).to.be.deep.equal(latestRootOfRoots);
    });
  });
});

describeEachCurve("Compare historical roots with latest roots from tree", (curve) => {
  let identity, prevState;
  let historyClaimsTreeRoot, historyRevocationsTreeRoot, historyRootsTreeRoot;
  let reference, prevStateInfo;

  before(async function () {
    const { identityExample } = await deploy(identityExampleModules[curve]);

    identity = identityExample;
  });

  describe("Check prev states", () => {
    before(async function () {
      await identity.addClaimHash(1, 2);
      await identity.revokeClaim(1);
      await identity.transitState();
      prevState = await identity.getLatestPublishedState();

      reference = await identityReference(curve);
      await reference.claims.add(1n, 2n);
      await reference.revocations.add(1n, 0n);
      await reference.recordClaimsRoot();
    });
    it("Compare latest claims tree root", async function () {
      const latestClaimsTreeRoot = await identity.getClaimsTreeRoot();
      const history = await identity.getRootsByState(prevState);

      expect(latestClaimsTreeRoot).to.be.not.equal(0);
      expect(history.claimsRoot).to.be.deep.equal(latestClaimsTreeRoot);
      historyClaimsTreeRoot = latestClaimsTreeRoot;
      expect(history.claimsRoot).to.be.equal(reference.claims.root());
    });
    it("Compare latest revocations tree root", async function () {
      const latestReocationsTreeRoot = await identity.getRevocationsTreeRoot();
      const history = await identity.getRootsByState(prevState);

      expect(latestReocationsTreeRoot).to.be.not.equal(0);
      expect(history.revocationsRoot).to.be.deep.equal(latestReocationsTreeRoot);
      historyRevocationsTreeRoot = latestReocationsTreeRoot;
      expect(history.revocationsRoot).to.be.equal(reference.revocations.root());
    });
    it("Compare latest roots tree root", async function () {
      const latestRootOfRoots = await identity.getRootsTreeRoot();
      const history = await identity.getRootsByState(prevState);

      expect(latestRootOfRoots).to.be.not.equal(0);
      expect(history.rootsRoot).to.be.deep.equal(latestRootOfRoots);
      historyRootsTreeRoot = latestRootOfRoots;
      expect(history.rootsRoot).to.be.equal(reference.roots.root());
    });
  });

  describe("Check next states", () => {
    before(async function () {
      await identity.addClaimHash(2, 2);
      await identity.revokeClaim(2);
      await identity.transitState();

      prevStateInfo = reference.stateInfo();
      await reference.claims.add(2n, 2n);
      await reference.revocations.add(2n, 0n);
      await reference.recordClaimsRoot();
    });
    it("Check historical claims tree root", async function () {
      const latestClaimsTreeRoot = await identity.getClaimsTreeRoot();
      const history = await identity.getRootsByState(prevState);
      expect(latestClaimsTreeRoot).to.be.not.equal(0);
      expect(history.claimsRoot).to.not.deep.equal(latestClaimsTreeRoot);
      expect(history.claimsRoot).to.be.deep.equal(historyClaimsTreeRoot);
      expect(history.claimsRoot).to.be.equal(prevStateInfo.claimsRoot);
    });
    it("Check historical revocations tree root", async function () {
      const latestReocationsTreeRoot = await identity.getRevocationsTreeRoot();
      const history = await identity.getRootsByState(prevState);

      expect(latestReocationsTreeRoot).to.be.not.equal(0);
      expect(history.revocationsRoot).to.not.deep.equal(latestReocationsTreeRoot);
      expect(history.revocationsRoot).to.be.deep.equal(historyRevocationsTreeRoot);
      expect(history.revocationsRoot).to.be.equal(prevStateInfo.revocationsRoot);
    });
    it("Check historical roots tree root", async function () {
      const latestRootOfRoots = await identity.getRootsTreeRoot();
      const history = await identity.getRootsByState(prevState);

      expect(latestRootOfRoots).to.be.not.equal(0);
      expect(history.rootsRoot).to.not.deep.equal(latestRootOfRoots);
      expect(history.rootsRoot).to.be.deep.equal(historyRootsTreeRoot);
      expect(history.rootsRoot).to.be.equal(prevStateInfo.rootsRoot);
    });
  });
});

describe("Genesis state doens't have history of states", () => {
  let identity;

  before(async function () {
    const { identityExample } = await deploy(IdentityExampleModule);

    identity = identityExample;
  });

  describe("Empty history map", () => {
    it("Got an error", async function () {
      const latestState = await identity.calcIdentityState();
      try {
        await identity.getRootsByState(latestState);
        expect.fail("The transaction should have thrown an error");
      } catch (err: any) {
        expect(err.message).to.include("RootsForThisStateDoesntExist");
      }
    });
  });
});
