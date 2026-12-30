import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import {
  contractsInfo,
  TRANSPARENT_UPGRADEABLE_PROXY_ABI,
  TRANSPARENT_UPGRADEABLE_PROXY_BYTECODE,
} from "../../helpers/constants";
import {
  Create2AddressAnchorAtModule,
  StateBlsAtModule,
  UniversalVerifierV4AtModule,
  UniversalVerifierV4NewImplementationAtModule,
} from "./contractsAt";

export const UniversalVerifierV4ProxyFirstImplementationModule = buildModule(
  "UniversalVerifierV4ProxyFirstImplementationModule",
  (m) => {
    const proxyAdminOwner = m.getParameter("proxyAdminOwner");

    // The same CREATE2 address on every chain: the first implementation is the anchor, so the proxy
    // constructor arguments are constant. A later upgrade switches to the real implementation.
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
      [create2AddressAnchor, proxyAdminOwner, contractsInfo.UNIVERSAL_VERIFIER_V4.create2Calldata],
    );

    const proxyAdminAddress = m.readEventArgument(proxy, "AdminChanged", "newAdmin");
    const proxyAdmin = m.contractAt("ProxyAdmin", proxyAdminAddress);
    return { proxyAdmin, proxy };
  },
);

export const UniversalVerifierV4FinalImplementationModule = buildModule(
  "UniversalVerifierV4FinalImplementationModule",
  (m) => {
    // Its own library, not VerifierLibModule: chain journals record an older VerifierLib under that
    // id, and Ignition reuses a recorded deployment without comparing bytecode. Deploy this module
    // with the basic strategy: under create2 it collides with any identical VerifierLib.
    const verifierLib = m.contract(contractsInfo.VERIFIER_LIB.name);

    // No StateBls here: step 1 runs before StateBls has to exist, and recording its address now
    // would clash with a later deployment of StateBls at another address.
    const newImplementation = m.contract(contractsInfo.UNIVERSAL_VERIFIER_V4.name, [], {
      libraries: {
        VerifierLib: verifierLib,
      },
    });
    return {
      verifierLib,
      newImplementation,
    };
  },
);

export const UniversalVerifierV4ProxyModule = buildModule("UniversalVerifierV4ProxyModule", (m) => {
  const { proxy, proxyAdmin } = m.useModule(UniversalVerifierV4ProxyFirstImplementationModule);

  const { verifierLib, newImplementation } = m.useModule(
    UniversalVerifierV4FinalImplementationModule,
  );

  return {
    verifierLib,
    newImplementation,
    proxyAdmin,
    proxy,
  };
});

const UniversalVerifierV4ProxyFinalImplementationModule = buildModule(
  "UniversalVerifierV4ProxyFinalImplementationModule",
  (m) => {
    const { proxy, proxyAdmin } = m.useModule(UniversalVerifierV4AtModule);

    const state = m.useModule(StateBlsAtModule).proxy;
    const { contract: newImplementation } = m.useModule(
      UniversalVerifierV4NewImplementationAtModule,
    );

    const proxyAdminOwner = m.getAccount(0);
    const initializeData = m.encodeFunctionCall(newImplementation, "initialize", [
      state,
      proxyAdminOwner,
    ]);

    m.call(proxyAdmin, "upgradeAndCall", [proxy, newImplementation, initializeData], {
      from: proxyAdminOwner,
    });

    return {
      state,
      newImplementation,
      proxyAdmin,
      proxy,
    };
  },
);

const UniversalVerifierV4Module = buildModule("UniversalVerifierV4Module", (m) => {
  const { state, newImplementation, proxyAdmin, proxy } = m.useModule(
    UniversalVerifierV4ProxyFinalImplementationModule,
  );

  const universalVerifier = m.contractAt(contractsInfo.UNIVERSAL_VERIFIER_V4.name, proxy);

  return {
    universalVerifier,
    state,
    newImplementation,
    proxyAdmin,
    proxy,
  };
});

export default UniversalVerifierV4Module;
