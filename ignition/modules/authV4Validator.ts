import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import {
  contractsInfo,
  TRANSPARENT_UPGRADEABLE_PROXY_ABI,
  TRANSPARENT_UPGRADEABLE_PROXY_BYTECODE,
} from "../../helpers/constants";
import { Groth16VerifierAuthV4Module } from "./groth16verifiers";
import {
  AuthV4ValidatorAtModule,
  AuthV4ValidatorNewImplementationAtModule,
  Create2AddressAnchorAtModule,
  Groth16VerifierAuthV4WrapperAtModule,
  StateBlsAtModule,
} from "./contractsAt";

const AuthV4ValidatorProxyFirstImplementationModule = buildModule(
  "AuthV4ValidatorProxyFirstImplementationModule",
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
      [create2AddressAnchor, proxyAdminOwner, contractsInfo.VALIDATOR_AUTH_V4.create2Calldata],
    );

    const proxyAdminAddress = m.readEventArgument(proxy, "AdminChanged", "newAdmin");
    const proxyAdmin = m.contractAt("ProxyAdmin", proxyAdminAddress);
    return { proxyAdmin, proxy };
  },
);

const AuthV4ValidatorFinalImplementationModule = buildModule(
  "AuthV4ValidatorFinalImplementationModule",
  (m) => {
    const state = m.useModule(StateBlsAtModule).proxy;
    const { groth16VerifierAuthV4: groth16Verifier } = m.useModule(Groth16VerifierAuthV4Module);
    const newImplementation = m.contract(contractsInfo.VALIDATOR_AUTH_V4.name);
    return {
      groth16Verifier,
      state,
      newImplementation,
    };
  },
);

export const AuthV4ValidatorProxyModule = buildModule("AuthV4ValidatorProxyModule", (m) => {
  const { proxy, proxyAdmin } = m.useModule(AuthV4ValidatorProxyFirstImplementationModule);
  const { newImplementation, groth16Verifier, state } = m.useModule(
    AuthV4ValidatorFinalImplementationModule,
  );
  return {
    groth16Verifier,
    newImplementation,
    state,
    proxyAdmin,
    proxy,
  };
});

const AuthV4ValidatorProxyFinalImplementationModule = buildModule(
  "AuthV4ValidatorProxyFinalImplementationModule",
  (m) => {
    const proxyAdminOwner = m.getAccount(0);
    const { proxy, proxyAdmin } = m.useModule(AuthV4ValidatorAtModule);
    const { contract: groth16Verifier } = m.useModule(Groth16VerifierAuthV4WrapperAtModule);
    const { contract: newImplementation } = m.useModule(AuthV4ValidatorNewImplementationAtModule);
    const state = m.useModule(StateBlsAtModule).proxy;

    const initializeData = m.encodeFunctionCall(newImplementation, "initialize", [
      state,
      groth16Verifier,
      proxyAdminOwner,
    ]);

    m.call(proxyAdmin, "upgradeAndCall", [proxy, newImplementation, initializeData], {
      from: proxyAdminOwner,
    });

    return {
      groth16Verifier,
      newImplementation,
      proxyAdmin,
      proxy,
    };
  },
);

const AuthV4ValidatorModule = buildModule("AuthV4ValidatorModule", (m) => {
  const { groth16Verifier, newImplementation, proxyAdmin, proxy } = m.useModule(
    AuthV4ValidatorProxyFinalImplementationModule,
  );

  const authV4Validator = m.contractAt(contractsInfo.VALIDATOR_AUTH_V4.name, proxy);

  return {
    authV4Validator,
    groth16Verifier,
    newImplementation,
    proxyAdmin,
    proxy,
  };
});

export default AuthV4ValidatorModule;
