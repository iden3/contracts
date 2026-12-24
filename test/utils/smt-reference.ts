import { newMemEmptyTrie, SMT, SMTMemDb } from "circomlibjs";
import type { PoseidonCurve } from "../../ignition/modules/curves";
import type { FixedArray, MtpProof } from "./state-utils";

// Building a curve takes a couple of hundred ms, so the trees of a curve share one build.
const builds = new Map<PoseidonCurve, ReturnType<typeof newMemEmptyTrie>>();

/**
 * What SmtLib computes, worked out off chain on circomlib's sparse Merkle tree.
 *
 * That tree has no depth limit and no fixed length proof, so both are added here. It also reduces
 * a key modulo the field before reading its path bits, where SmtLib reads the bits of the uint256
 * it is given, so numbers outside the field are refused rather than answered differently.
 */
export async function smtReference(curve: PoseidonCurve, maxDepth: number) {
  if (!builds.has(curve)) builds.set(curve, newMemEmptyTrie(curve));
  const { hash0, hash1, F } = await builds.get(curve)!;
  const tree = new SMT(new SMTMemDb(F), F.zero, hash0, hash1, F);

  const inField = (n: bigint) => {
    if (n >= F.p) throw new Error(`${n} is not in the ${curve} scalar field`);
    return n;
  };

  return {
    async add(i: bigint, v: bigint) {
      const at = await tree.find(inField(i));
      if (at.found) {
        await tree.update(i, inField(v));
        return;
      }
      // The leaf already on this path has to part from the new one within maxDepth bits.
      if (!at.isOld0 && BigInt.asUintN(maxDepth, i ^ F.toObject(at.notFoundKey)) === 0n) {
        throw new Error("Max depth reached");
      }
      await tree.insert(i, inField(v));
    },

    root: (): bigint => F.toObject(tree.root),

    async proof(index: bigint): Promise<MtpProof> {
      const at = await tree.find(inField(index));
      const auxExistence = !at.found && !at.isOld0;
      const auxIndex: bigint = auxExistence ? F.toObject(at.notFoundKey) : 0n;
      const auxValue: bigint = auxExistence ? F.toObject(at.notFoundValue) : 0n;
      const path: bigint[] = at.siblings.map((sibling) => F.toObject(sibling));
      const siblings = Array.from({ length: maxDepth }, (_, depth) => path[depth] ?? 0n);
      return {
        root: F.toObject(tree.root),
        existence: at.found,
        siblings: siblings as FixedArray<bigint, 64>,
        index,
        // SmtLib puts the auxiliary leaf's value here too.
        value: at.found ? F.toObject(at.foundValue) : auxValue,
        auxExistence,
        auxIndex,
        auxValue,
      };
    },
  };
}
