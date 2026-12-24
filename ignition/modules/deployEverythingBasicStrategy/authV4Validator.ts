import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import {
  contractsInfo,
  TRANSPARENT_UPGRADEABLE_PROXY_ABI,
  TRANSPARENT_UPGRADEABLE_PROXY_BYTECODE,
} from "../../../helpers/constants";
import { Groth16VerifierAuthV4Module } from "./groth16verifiers";
import { StateBlsModule } from "./state";

export const AuthV4ValidatorImplementationModule = buildModule(
  "AuthV4ValidatorImplementationModule",
  (m) => {
    const implementation = m.contract(contractsInfo.VALIDATOR_AUTH_V4.name);
    return { implementation };
  },
);

const AuthV4ValidatorProxyModule = buildModule("AuthV4ValidatorProxyModule", (m) => {
  const { implementation } = m.useModule(AuthV4ValidatorImplementationModule);
  const { groth16VerifierAuthV4 } = m.useModule(Groth16VerifierAuthV4Module);
  const state = m.useModule(StateBlsModule).state;

  const proxyAdminOwner = m.getAccount(0);
  const contractOwner = m.getAccount(0);

  const initializeData = m.encodeFunctionCall(implementation, "initialize", [
    state,
    groth16VerifierAuthV4,
    contractOwner,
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

  return { proxy, state, implementation };
});

const AuthV4ValidatorModule = buildModule("AuthV4ValidatorModule", (m) => {
  const { proxy, state, implementation } = m.useModule(AuthV4ValidatorProxyModule);
  const authV4Validator = m.contractAt(contractsInfo.VALIDATOR_AUTH_V4.name, proxy);
  return { authV4Validator, state, implementation };
});

export default AuthV4ValidatorModule;
