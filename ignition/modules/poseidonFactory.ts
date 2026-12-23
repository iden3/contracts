import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import { poseidonContract } from "circomlibjs";

export type PoseidonCurve = "bn128" | "bls12381";

export function buildPoseidonElementModule(
  moduleId: string,
  contractName: string,
  nInputs: number,
  curve: PoseidonCurve,
) {
  return buildModule(moduleId, (m) => {
    const poseidon = m.contract(contractName, {
      abi: poseidonContract.generateABI(nInputs),
      contractName: contractName,
      bytecode: poseidonContract.createCode(nInputs, curve),
      sourceName: "",
      linkReferences: {},
    });
    return { poseidon };
  });
}
