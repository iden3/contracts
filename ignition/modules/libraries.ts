import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import { buildPoseidonElementModule } from "./poseidonFactory";
import { Poseidon2AtModule, Poseidon3AtModule } from "./contractsAt";

export const Poseidon1Module = buildPoseidonElementModule(
  "Poseidon1Module",
  "Poseidon1Element",
  1,
  "bn128",
);

export const Poseidon2Module = buildPoseidonElementModule(
  "Poseidon2Module",
  "Poseidon2Element",
  2,
  "bn128",
);

export const Poseidon3Module = buildPoseidonElementModule(
  "Poseidon3Module",
  "Poseidon3Element",
  3,
  "bn128",
);

export const Poseidon4Module = buildPoseidonElementModule(
  "Poseidon4Module",
  "Poseidon4Element",
  4,
  "bn128",
);

export const Poseidon5Module = buildPoseidonElementModule(
  "Poseidon5Module",
  "Poseidon5Element",
  5,
  "bn128",
);

export const Poseidon6Module = buildPoseidonElementModule(
  "Poseidon6Module",
  "Poseidon6Element",
  6,
  "bn128",
);

export const PoseidonBls1Module = buildPoseidonElementModule(
  "PoseidonBls1Module",
  "PoseidonBls1Element",
  1,
  "bls12381",
);

export const PoseidonBls2Module = buildPoseidonElementModule(
  "PoseidonBls2Module",
  "PoseidonBls2Element",
  2,
  "bls12381",
);

export const PoseidonBls3Module = buildPoseidonElementModule(
  "PoseidonBls3Module",
  "PoseidonBls3Element",
  3,
  "bls12381",
);

export const PoseidonBls4Module = buildPoseidonElementModule(
  "PoseidonBls4Module",
  "PoseidonBls4Element",
  4,
  "bls12381",
);

export const PoseidonBls5Module = buildPoseidonElementModule(
  "PoseidonBls5Module",
  "PoseidonBls5Element",
  5,
  "bls12381",
);

export const PoseidonBls6Module = buildPoseidonElementModule(
  "PoseidonBls6Module",
  "PoseidonBls6Element",
  6,
  "bls12381",
);

export const SmtLibModule = buildModule("SmtLibModule", (m) => {
  const poseidon2Element = m.useModule(Poseidon2AtModule).contract;
  const poseidon3Element = m.useModule(Poseidon3AtModule).contract;

  const smtLib = m.contract("SmtLib", [], {
    libraries: {
      PoseidonUnit2L: poseidon2Element,
      PoseidonUnit3L: poseidon3Element,
    },
  });
  return { smtLib };
});

export const SpongePoseidonModule = buildModule("SpongePoseidonModule", (m) => {
  const poseidon6Element = m.useModule(Poseidon6Module).poseidon;

  const spongePoseidon = m.contract("SpongePoseidon", [], {
    libraries: {
      PoseidonUnit6L: poseidon6Element,
    },
  });
  return { spongePoseidon };
});
