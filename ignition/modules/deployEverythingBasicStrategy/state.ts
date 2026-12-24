import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import { poseidonModules, smtLibModules } from "./libraries";
import { CurveSpec, mapCurves } from "../curves";
import { stateTransitionVerifierModules } from "./groth16verifiers";
import {
  contractsInfo,
  TRANSPARENT_UPGRADEABLE_PROXY_ABI,
  TRANSPARENT_UPGRADEABLE_PROXY_BYTECODE,
} from "../../../helpers/constants";

export const CrossChainProofValidatorModule = buildModule("CrossChainProofValidatorModule", (m) => {
  const domainName = "StateInfo";
  const signatureVersion = "1";
  const oracleSigningAddress = m.getParameter("oracleSigningAddress");

  const crossChainProofValidator = m.contract(contractsInfo.CROSS_CHAIN_PROOF_VALIDATOR.name, [
    domainName,
    signatureVersion,
    oracleSigningAddress,
  ]);

  return { crossChainProofValidator };
});

const StateLibModule = buildModule("StateLibModule", (m) => {
  const stateLib = m.contract("StateLib");
  return { stateLib };
});

function buildStateModule(spec: CurveSpec) {
  const { curve, infix, stateProxy, stateTransitionVerifierSetter } = spec;

  const implementationModule = buildModule(`State${infix}ImplementationModule`, (m) => {
    const poseidon1 = m.useModule(poseidonModules[curve].poseidon1).poseidon;
    const groth16Verifier = m.useModule(
      stateTransitionVerifierModules[curve],
    ).groth16VerifierStateTransition;
    const { stateLib } = m.useModule(StateLibModule);
    const { smtLib } = m.useModule(smtLibModules[curve]);
    const { crossChainProofValidator } = m.useModule(CrossChainProofValidatorModule);

    const implementation = m.contract(stateProxy.name, [], {
      libraries: {
        StateLib: stateLib,
        SmtLib: smtLib,
        PoseidonUnit1L: poseidon1,
      },
    });

    return {
      crossChainProofValidator,
      groth16Verifier,
      implementation,
      stateLib,
      smtLib,
    };
  });

  const proxyModule = buildModule(`State${infix}ProxyModule`, (m) => {
    const { crossChainProofValidator, groth16Verifier, implementation, stateLib, smtLib } =
      m.useModule(implementationModule);

    const proxyAdminOwner = m.getAccount(0);

    const defaultIdType = m.getParameter("defaultIdType");
    if (!defaultIdType) {
      throw new Error(`Failed to find defaultIdType in Map for chainId ${defaultIdType}`);
    }
    const initializeData = m.encodeFunctionCall(implementation, "initialize", [
      groth16Verifier,
      defaultIdType,
      proxyAdminOwner,
      crossChainProofValidator,
    ]);

    const proxy = m.contract(
      "TransparentUpgradeableProxy",
      {
        abi: TRANSPARENT_UPGRADEABLE_PROXY_ABI,
        contractName: "TransparentUpgradeableProxy",
        bytecode: TRANSPARENT_UPGRADEABLE_PROXY_BYTECODE,
        sourceName: "",
        linkReferences: {},
      },
      [implementation, proxyAdminOwner, initializeData],
    );

    return { proxy, implementation, crossChainProofValidator, stateLib, smtLib, groth16Verifier };
  });

  return buildModule(`State${infix}Module`, (m) => {
    const { proxy, implementation, crossChainProofValidator, stateLib, smtLib, groth16Verifier } =
      m.useModule(proxyModule);
    const state = m.contractAt(stateProxy.name, proxy);
    if (stateTransitionVerifierSetter) {
      m.call(state, stateTransitionVerifierSetter, [groth16Verifier], { from: m.getAccount(0) });
    }
    return { state, implementation, crossChainProofValidator, stateLib, smtLib, groth16Verifier };
  });
}

export const stateModules = mapCurves(buildStateModule);

export const StateBlsModule = stateModules.bls12381;

export default stateModules.bn128;
