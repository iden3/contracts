import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import type { ContractFuture, IgnitionModuleBuilder } from "@nomicfoundation/ignition-core";
import { contractsInfo } from "../../helpers/constants";
import { buildPoseidonElementModule } from "./poseidonFactory";

export type PoseidonCurve = "bn128" | "bls12381";

export interface CurveSpec {
  curve: PoseidonCurve;
  // Part of module ids and Poseidon element names. Empty for bn128, whose ids are recorded on chain.
  infix: string;
  stateProxy: { create2Calldata: string };
  // State.transitState takes a BN254-shaped proof, so other curves have no verifier to deploy.
  hasStateTransitionVerifier: boolean;
}

export const CURVES: Record<PoseidonCurve, CurveSpec> = {
  bn128: {
    curve: "bn128",
    infix: "",
    stateProxy: contractsInfo.STATE,
    hasStateTransitionVerifier: true,
  },
  bls12381: {
    curve: "bls12381",
    infix: "Bls",
    stateProxy: contractsInfo.STATE_BLS,
    hasStateTransitionVerifier: false,
  },
};

export function mapCurves<T>(build: (spec: CurveSpec) => T) {
  return Object.fromEntries(
    Object.values(CURVES).map((spec) => [spec.curve, build(spec)]),
  ) as Record<PoseidonCurve, T>;
}

export function buildPoseidonElementModules({ curve, infix }: CurveSpec) {
  const build = (nInputs: number) =>
    buildPoseidonElementModule(
      `Poseidon${infix}${nInputs}Module`,
      `Poseidon${infix}${nInputs}Element`,
      nInputs,
      curve,
    );

  return {
    poseidon1: build(1),
    poseidon2: build(2),
    poseidon3: build(3),
    poseidon4: build(4),
    poseidon5: build(5),
    poseidon6: build(6),
  };
}

// The library keys are the names SmtLib's bytecode links against, the same for every curve.
export function buildSmtLibModule(
  moduleId: string,
  usePoseidons: (m: IgnitionModuleBuilder) => {
    poseidon2: ContractFuture<string>;
    poseidon3: ContractFuture<string>;
  },
) {
  return buildModule(moduleId, (m) => {
    const { poseidon2, poseidon3 } = usePoseidons(m);

    const smtLib = m.contract("SmtLib", [], {
      libraries: {
        PoseidonUnit2L: poseidon2,
        PoseidonUnit3L: poseidon3,
      },
    });
    return { smtLib };
  });
}
