import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import { contractsInfo } from "../../../helpers/constants";

const version = "V".concat(
  contractsInfo.VALIDATOR_V4.version.replaceAll(".", "_").replaceAll("-", "_"),
);

const UpgradeCredentialAtomicQueryV4ValidatorModule = buildModule(
  "UpgradeCredentialAtomicQueryV4ValidatorModule".concat(version),
  (m) => {
    const proxyAdminOwner = m.getAccount(0);
    const proxyAddress = m.getParameter("proxyAddress");
    const proxyAdminAddress = m.getParameter("proxyAdminAddress");
    const proxy = m.contractAt(contractsInfo.VALIDATOR_V4.name, proxyAddress, {
      id: "Proxy",
    });
    const proxyAdmin = m.contractAt("ProxyAdmin", proxyAdminAddress);

    const groth16VerifierV4 = m.contract(contractsInfo.GROTH16_VERIFIER_V4.name);
    const groth16VerifierV4_16_16_64_16_32 = m.contract(
      contractsInfo.GROTH16_VERIFIER_V4_16_16_64_16_32.name,
    );
    const newImplementation = m.contract(contractsInfo.VALIDATOR_V4.name);

    // As we are working with same proxy the storage is already initialized
    const initializeData = "0x";

    m.call(proxyAdmin, "upgradeAndCall", [proxy, newImplementation, initializeData], {
      from: proxyAdminOwner,
    });

    return {
      credentialAtomicQueryV4Validator: proxy,
      newImplementation,
      groth16VerifierV4,
      groth16VerifierV4_16_16_64_16_32,
      proxyAdmin,
      proxy,
    };
  },
);

export default UpgradeCredentialAtomicQueryV4ValidatorModule;
