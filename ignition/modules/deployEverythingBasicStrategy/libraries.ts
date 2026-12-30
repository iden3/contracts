import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import { buildPoseidonElementModules, buildSmtLibModule, mapCurves } from "../curves";

export const poseidonModules = mapCurves(buildPoseidonElementModules);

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
    poseidon2: m.useModule(poseidonModules[curve].poseidon2).poseidon,
    poseidon3: m.useModule(poseidonModules[curve].poseidon3).poseidon,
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

export const PoseidonBlsFacadeModule = buildModule("PoseidonBlsFacadeModule", (m) => {
  const poseidon1Element = m.useModule(PoseidonBls1Module).poseidon;
  const poseidon2Element = m.useModule(PoseidonBls2Module).poseidon;
  const poseidon3Element = m.useModule(PoseidonBls3Module).poseidon;
  const poseidon4Element = m.useModule(PoseidonBls4Module).poseidon;
  const poseidon5Element = m.useModule(PoseidonBls5Module).poseidon;
  const poseidon6Element = m.useModule(PoseidonBls6Module).poseidon;

  const poseidonBlsFacade = m.contract("PoseidonBlsFacade", [], {
    libraries: {
      PoseidonBlsUnit1L: poseidon1Element,
      PoseidonBlsUnit2L: poseidon2Element,
      PoseidonBlsUnit3L: poseidon3Element,
      PoseidonBlsUnit4L: poseidon4Element,
      PoseidonBlsUnit5L: poseidon5Element,
      PoseidonBlsUnit6L: poseidon6Element,
    },
  });

  return { poseidonBlsFacade };
});
