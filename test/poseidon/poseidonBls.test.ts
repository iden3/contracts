import { expect } from "chai";
import { network } from "hardhat";
import { buildPoseidonOpt } from "circomlibjs";
import { PoseidonBlsFacadeModule } from "../../ignition/modules/deployEverythingBasicStrategy/libraries";

const { ignition } = await network.connect();

// Hashes of [1, 2, ..., n], extracted from circomlibjs buildPoseidonOpt("bls12381")
const pinnedHashes = [
  33312903538086167554741214005086116725441315171650202128840830167854170336490n,
  18456658763349757341014058622209659766100673761449600566550821987295786346378n,
  41091099622722973056082071867846799679887891223501702244297781245659866568853n,
  19254296030192702347705476604674913000958357963414387321395030558732596555288n,
  7376750905300142362195411781970689008850540288559946862310973753650856135336n,
  31815149249972729792868422009383034916427141039619745970636271854134986096742n,
];

describe("poseidon bls12-381", () => {
  let poseidonBlsFacade;
  let oracle;

  before(async () => {
    ({ poseidonBlsFacade } = await ignition.deploy(PoseidonBlsFacadeModule));
    oracle = await buildPoseidonOpt("bls12381");
  });

  pinnedHashes.forEach((pinned, i) => {
    const inputs = Array.from({ length: i + 1 }, (_, j) => BigInt(j + 1));

    it(`check poseidon${inputs.length} hash function with inputs [${inputs.join(", ")}]`, async () => {
      const resJs = oracle.F.toObject(oracle(inputs));
      const resSC = await poseidonBlsFacade[`poseidon${inputs.length}`](inputs);
      expect(resJs).to.be.equal(pinned);
      expect(resSC).to.be.equal(pinned);
    });
  });
});
