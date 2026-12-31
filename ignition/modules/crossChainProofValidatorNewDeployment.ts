import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import { contractsInfo } from "../../helpers/constants";

export const CrossChainProofValidatorModuleNewDeploymentVersion = "V1";

export const CrossChainProofValidatorModuleNewDeployment = buildModule(
  "CrossChainProofValidatorModule".concat(CrossChainProofValidatorModuleNewDeploymentVersion),
  (m) => {
    const domainName = "StateInfo";
    const signatureVersion = "1";
    const oracleSigningAddress = m.getParameter("oracleSigningAddress");

    const crossChainProofValidator = m.contract(contractsInfo.CROSS_CHAIN_PROOF_VALIDATOR.name, [
      domainName,
      signatureVersion,
      oracleSigningAddress,
    ]);

    return { crossChainProofValidator };
  },
);
