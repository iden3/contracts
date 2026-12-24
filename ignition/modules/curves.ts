import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import type { ContractFuture, IgnitionModuleBuilder } from "@nomicfoundation/ignition-core";
import { contractsInfo } from "../../helpers/constants";
import { buildPoseidonElementModule } from "./poseidonFactory";

export type PoseidonCurve = "bn128" | "bls12381";

export interface CurveSpec {
  curve: PoseidonCurve;
  // Part of module ids and Poseidon element names. Empty for bn128, whose ids are recorded on chain.
  infix: string;
  // name is the State contract deployed behind the proxy.
  stateProxy: { name: string; create2Calldata: string };
  stateTransitionVerifier: { name: string };
  // State function that stores the verifier, when its transitState does not use initialize's.
  stateTransitionVerifierSetter?: string;
}

export const CURVES: Record<PoseidonCurve, CurveSpec> = {
  bn128: {
    curve: "bn128",
    infix: "",
    stateProxy: contractsInfo.STATE,
    stateTransitionVerifier: contractsInfo.GROTH16_VERIFIER_STATE_TRANSITION,
  },
  bls12381: {
    curve: "bls12381",
    infix: "Bls",
    stateProxy: contractsInfo.STATE_BLS,
    stateTransitionVerifier: contractsInfo.GROTH16_VERIFIER_STATE_TRANSITION_V4,
    stateTransitionVerifierSetter: "setVerifierBls",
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

export function buildStateTransitionVerifierModule({
  stateTransitionVerifier: { name },
}: CurveSpec) {
  return buildModule(`${name}Module`, (m) => {
    const groth16VerifierStateTransition = m.contract(name);
    return { groth16VerifierStateTransition };
  });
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
