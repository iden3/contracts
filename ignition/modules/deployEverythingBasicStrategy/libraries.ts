import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import { buildPoseidonElementModule } from "../poseidonFactory";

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

export const SmtLibModule = buildModule("SmtLibModule", (m) => {
  const poseidon2Element = m.useModule(Poseidon2Module).poseidon;
  const poseidon3Element = m.useModule(Poseidon3Module).poseidon;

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

export const PoseidonFacadeModule = buildModule("PoseidonFacadeModule", (m) => {
  const poseidon1Element = m.useModule(Poseidon1Module).poseidon;
  const poseidon2Element = m.useModule(Poseidon2Module).poseidon;
  const poseidon3Element = m.useModule(Poseidon3Module).poseidon;
  const poseidon4Element = m.useModule(Poseidon4Module).poseidon;
  const poseidon5Element = m.useModule(Poseidon5Module).poseidon;
  const poseidon6Element = m.useModule(Poseidon6Module).poseidon;

  const spongePoseidon = m.useModule(SpongePoseidonModule).spongePoseidon;

  const poseidonFacade = m.contract("PoseidonFacade", [], {
    libraries: {
      PoseidonUnit1L: poseidon1Element,
      PoseidonUnit2L: poseidon2Element,
      PoseidonUnit3L: poseidon3Element,
      PoseidonUnit4L: poseidon4Element,
      PoseidonUnit5L: poseidon5Element,
      PoseidonUnit6L: poseidon6Element,
      SpongePoseidon: spongePoseidon,
    },
  });

  return { poseidonFacade };
});
