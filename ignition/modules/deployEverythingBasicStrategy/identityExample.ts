import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import { poseidonModules, smtLibModules } from "./libraries";
import { stateModules } from "./state";
import { mapCurves, type CurveSpec } from "../curves";

// ClaimBuilder never hashes, so every curve links the same one.
const ClaimBuilderModule = buildModule("ClaimBuilderModule", (m) => {
  const claimBuilder = m.contract("ClaimBuilder");
  return { claimBuilder };
});

function buildIdentityExampleModule({ curve, infix }: CurveSpec) {
  // The library keys are the names IdentityLib's bytecode links against, the same for every curve.
  const identityLibModule = buildModule(`IdentityLib${infix}Module`, (m) => {
    const poseidon3 = m.useModule(poseidonModules[curve].poseidon3).poseidon;
    const poseidon4 = m.useModule(poseidonModules[curve].poseidon4).poseidon;
    const smtLib = m.useModule(smtLibModules[curve]).smtLib;

    const identityLib = m.contract("IdentityLib", [], {
      libraries: {
        SmtLib: smtLib,
        PoseidonUnit3L: poseidon3,
        PoseidonUnit4L: poseidon4,
      },
    });
    return { identityLib };
  });

  const proxyModule = buildModule(`IdentityExample${infix}ProxyModule`, (m) => {
    const proxyAdminOwner = m.getAccount(0);

    const { claimBuilder } = m.useModule(ClaimBuilderModule);
    const { identityLib } = m.useModule(identityLibModule);
    const state = m.useModule(stateModules[curve]).state;
    const defaultIdType = m.getParameter("defaultIdType");

    const identityExample = m.contract("IdentityExample", [], {
      libraries: {
        ClaimBuilder: claimBuilder,
        IdentityLib: identityLib,
      },
    });

    const proxy = m.contract("TransparentUpgradeableProxy", [
      identityExample,
      proxyAdminOwner,
      "0x",
    ]);

    const identityExampleProxy = m.contractAt("IdentityExample", proxy, {
      id: "identityExampleProxy",
    });

    m.call(identityExampleProxy, "initialize", [state, defaultIdType], {
      from: proxyAdminOwner,
    });

    const proxyAdminAddress = m.readEventArgument(proxy, "AdminChanged", "newAdmin");

    const proxyAdmin = m.contractAt("ProxyAdmin", proxyAdminAddress);

    return { proxyAdmin, proxy, state, identityLib };
  });

  return buildModule(`IdentityExample${infix}Module`, (m) => {
    const { proxy, proxyAdmin, state, identityLib } = m.useModule(proxyModule);
    const identityExample = m.contractAt("IdentityExample", proxy);

    return { identityExample, proxy, proxyAdmin, state, identityLib };
  });
}

export const identityExampleModules = mapCurves(buildIdentityExampleModule);

export default identityExampleModules.bn128;
