import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import { buildPoseidonElementModules, buildSmtLibModule, mapCurves } from "./curves";
import { contractsAtModules } from "./contractsAt";

const poseidonModules = mapCurves(buildPoseidonElementModules);

export const {
  poseidon1: Poseidon1Module,
  poseidon2: Poseidon2Module,
  poseidon3: Poseidon3Module,
  poseidon4: Poseidon4Module,
  poseidon5: Poseidon5Module,
  poseidon6: Poseidon6Module,
} = poseidonModules.bn128;

export const {
  poseidon1: PoseidonBls1Module,
  poseidon2: PoseidonBls2Module,
  poseidon3: PoseidonBls3Module,
  poseidon4: PoseidonBls4Module,
  poseidon5: PoseidonBls5Module,
  poseidon6: PoseidonBls6Module,
} = poseidonModules.bls12381;

export const smtLibModules = mapCurves(({ curve, infix }) =>
  buildSmtLibModule(`SmtLib${infix}Module`, (m) => ({
    poseidon2: m.useModule(contractsAtModules[curve].poseidon2).contract,
    poseidon3: m.useModule(contractsAtModules[curve].poseidon3).contract,
  })),
);

export const { bn128: SmtLibModule, bls12381: SmtLibBlsModule } = smtLibModules;

export const SpongePoseidonModule = buildModule("SpongePoseidonModule", (m) => {
  const poseidon6Element = m.useModule(Poseidon6Module).poseidon;

  const spongePoseidon = m.contract("SpongePoseidon", [], {
    libraries: {
      PoseidonUnit6L: poseidon6Element,
    },
  });
  return { spongePoseidon };
});
