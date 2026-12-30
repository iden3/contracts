import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import {
  contractsInfo,
  TRANSPARENT_UPGRADEABLE_PROXY_ABI,
  TRANSPARENT_UPGRADEABLE_PROXY_BYTECODE,
} from "../../../helpers/constants";
import { StateBlsModule } from "./state";
import { VerifierLibModule } from "./universalVerifier";

const UniversalVerifierV4ImplementationModule = buildModule(
  "UniversalVerifierV4ImplementationModule",
  (m) => {
    const { verifierLib } = m.useModule(VerifierLibModule);

    const implementation = m.contract(contractsInfo.UNIVERSAL_VERIFIER_V4.name, [], {
      libraries: {
        VerifierLib: verifierLib,
      },
    });

    return { implementation, verifierLib };
  },
);

const UniversalVerifierV4ProxyModule = buildModule("UniversalVerifierV4ProxyModule", (m) => {
  const { implementation, verifierLib } = m.useModule(UniversalVerifierV4ImplementationModule);
  const { state } = m.useModule(StateBlsModule);

  const proxyAdminOwner = m.getAccount(0);
  const contractOwner = m.getAccount(0);

  const initializeData = m.encodeFunctionCall(implementation, "initialize", [state, contractOwner]);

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

  return { proxy, implementation, verifierLib, state };
});

const UniversalVerifierV4Module = buildModule("UniversalVerifierV4Module", (m) => {
  const { proxy, implementation, verifierLib, state } = m.useModule(UniversalVerifierV4ProxyModule);
  const universalVerifier = m.contractAt(contractsInfo.UNIVERSAL_VERIFIER_V4.name, proxy);
  return {
    universalVerifier,
    universalVerifierImplementation: implementation,
    verifierLib,
    state,
  };
});

export default UniversalVerifierV4Module;
