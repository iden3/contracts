import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import {
  contractsInfo,
  TRANSPARENT_UPGRADEABLE_PROXY_ABI,
  TRANSPARENT_UPGRADEABLE_PROXY_BYTECODE,
} from "../../helpers/constants";
import { stateTransitionVerifierModules } from "./groth16verifiers";
import { CurveSpec, mapCurves } from "./curves";
import {
  contractsAtModules,
  Create2AddressAnchorAtModule,
  CrossChainProofValidatorAtModule,
  StateLibAtModule,
} from "./contractsAt";

export const StateLibModule = buildModule("StateLibModule", (m) => {
  const stateLib = m.contract("StateLib");
  return { stateLib };
});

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

function buildStateModules(spec: CurveSpec) {
  const { curve, infix, stateProxy, stateTransitionVerifierSetter } = spec;
  const contractsAt = contractsAtModules[curve];

  const proxyFirstImplementationModule = buildModule(
    `State${infix}ProxyFirstImplementationModule`,
    (m) => {
      const proxyAdminOwner = m.getParameter("proxyAdminOwner");

      // This contract is supposed to be deployed to the same address across many networks,
      // so the first implementation address is a dummy contract that does nothing but accepts any calldata.
      // Therefore, it is a mechanism to deploy TransparentUpgradeableProxy contract
      // with constant constructor arguments, so predictable init bytecode and predictable CREATE2 address.
      // Subsequent upgrades are supposed to switch this proxy to the real implementation.

      const create2AddressAnchor = m.useModule(Create2AddressAnchorAtModule).contract;
      const proxy = m.contract(
        "TransparentUpgradeableProxy",
        {
          abi: TRANSPARENT_UPGRADEABLE_PROXY_ABI,
          contractName: "TransparentUpgradeableProxy",
          bytecode: TRANSPARENT_UPGRADEABLE_PROXY_BYTECODE,
          sourceName: "",
          linkReferences: {},
        },
        [create2AddressAnchor, proxyAdminOwner, stateProxy.create2Calldata],
      );
      const proxyAdminAddress = m.readEventArgument(proxy, "AdminChanged", "newAdmin");
      const proxyAdmin = m.contractAt("ProxyAdmin", proxyAdminAddress);

      return { proxyAdmin, proxy };
    },
  );

  const finalImplementationModule = buildModule(`State${infix}FinalImplementationModule`, (m) => {
    const poseidon1 = m.useModule(contractsAt.poseidon1).contract;
    const groth16Verifier = m.useModule(
      stateTransitionVerifierModules[curve],
    ).groth16VerifierStateTransition;
    const { stateLib } = m.useModule(StateLibModule);
    const smtLib = m.useModule(contractsAt.smtLib).contract;
    const { crossChainProofValidator } = m.useModule(CrossChainProofValidatorModule);

    const newImplementation = m.contract(stateProxy.name, [], {
      libraries: {
        StateLib: stateLib,
        SmtLib: smtLib,
        PoseidonUnit1L: poseidon1,
      },
    });

    return {
      crossChainProofValidator,
      groth16Verifier,
      stateLib,
      newImplementation,
    };
  });

  const proxyModule = buildModule(`State${infix}ProxyModule`, (m) => {
    const { proxy, proxyAdmin } = m.useModule(proxyFirstImplementationModule);
    const { crossChainProofValidator, groth16Verifier, stateLib, newImplementation } =
      m.useModule(finalImplementationModule);

    return {
      crossChainProofValidator,
      groth16Verifier,
      stateLib,
      newImplementation,
      proxyAdmin,
      proxy,
    };
  });

  const proxyFinalImplementationModule = buildModule(
    `State${infix}ProxyFinalImplementationModule`,
    (m) => {
      const { proxy, proxyAdmin } = m.useModule(contractsAt.state);
      const { contract: newImplementation } = m.useModule(contractsAt.stateNewImplementation);
      const { contract: groth16Verifier } = m.useModule(contractsAt.stateTransitionVerifier);
      const { contract: crossChainProofValidator } = m.useModule(CrossChainProofValidatorAtModule);
      const { contract: stateLib } = m.useModule(StateLibAtModule);

      const proxyAdminOwner = m.getAccount(0);
      const defaultIdType = m.getParameter("defaultIdType");

      if (!defaultIdType) {
        throw new Error(`Failed to find defaultIdType in Map for chainId ${defaultIdType}`);
      }
      const initializeData = m.encodeFunctionCall(newImplementation, "initialize", [
        groth16Verifier,
        defaultIdType,
        proxyAdminOwner,
        crossChainProofValidator,
      ]);

      const upgrade = m.call(
        proxyAdmin,
        "upgradeAndCall",
        [proxy, newImplementation, initializeData],
        { from: proxyAdminOwner },
      );
      if (stateTransitionVerifierSetter) {
        m.call(proxy, stateTransitionVerifierSetter, [groth16Verifier], {
          from: proxyAdminOwner,
          after: [upgrade],
        });
      }

      return {
        proxy,
        proxyAdmin,
        newImplementation,
        groth16Verifier,
        crossChainProofValidator,
        stateLib,
      };
    },
  );

  const stateModule = buildModule(`State${infix}Module`, (m) => {
    const {
      crossChainProofValidator,
      groth16Verifier,
      stateLib,
      newImplementation,
      proxyAdmin,
      proxy,
    } = m.useModule(proxyFinalImplementationModule);

    const state = m.contractAt(stateProxy.name, proxy);

    return {
      state,
      crossChainProofValidator,
      groth16Verifier,
      stateLib,
      newImplementation,
      proxyAdmin,
      proxy,
    };
  });

  return { proxyModule, stateModule };
}

export const stateModules = mapCurves(buildStateModules);

export const StateProxyModule = stateModules.bn128.proxyModule;
export const StateBlsProxyModule = stateModules.bls12381.proxyModule;
export const StateBlsModule = stateModules.bls12381.stateModule;

export default stateModules.bn128.stateModule;
