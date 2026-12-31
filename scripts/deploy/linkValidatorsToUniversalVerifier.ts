import {
  getChainId,
  getConfig,
  getDeploymentParameters,
  sendContractTx,
} from "../../helpers/helperUtils";
import CredentialAtomicQueryMTPV2ValidatorModule, {
  CredentialAtomicQueryMTPV2ValidatorProxyModule,
} from "../../ignition/modules/credentialAtomicQueryMTPV2Validator";
import { contractsInfo } from "../../helpers/constants";
import CredentialAtomicQuerySigV2ValidatorModule, {
  CredentialAtomicQuerySigV2ValidatorProxyModule,
} from "../../ignition/modules/credentialAtomicQuerySigV2Validator";
import CredentialAtomicQueryV3ValidatorModule, {
  CredentialAtomicQueryV3ValidatorProxyModule,
} from "../../ignition/modules/credentialAtomicQueryV3Validator";
import AuthV2ValidatorModule, {
  AuthV2ValidatorProxyModule,
} from "../../ignition/modules/authV2Validator";
import EthIdentityValidatorModule, {
  EthIdentityValidatorProxyModule,
} from "../../ignition/modules/ethIdentityValidator";
import LinkedMultiQueryValidatorModule, {
  LinkedMultiQueryValidatorProxyModule,
} from "../../ignition/modules/linkedMultiQueryValidator";
import {
  AuthV2ValidatorAtModule,
  AuthV3_8_32ValidatorAtModule,
  AuthV3ValidatorAtModule,
  CredentialAtomicQueryMTPV2ValidatorAtModule,
  CredentialAtomicQuerySigV2ValidatorAtModule,
  CredentialAtomicQueryV3StableValidatorAtModule,
  CredentialAtomicQueryV3ValidatorAtModule,
  EthIdentityValidatorAtModule,
  LinkedMultiQueryStableValidatorAtModule,
  LinkedMultiQueryValidatorAtModule,
  UniversalVerifierAtModule,
  UniversalVerifierTestWrapperAtModule_ManyResponsesPerUserAndRequest,
} from "../../ignition/modules/contractsAt";
import { network } from "hardhat";
import CredentialAtomicQueryV3StableValidatorModule, {
  CredentialAtomicQueryV3StableValidatorProxyModule,
} from "../../ignition/modules/credentialAtomicQueryV3StableValidator";
import LinkedMultiQueryStableValidatorModule, {
  LinkedMultiQueryStableValidatorProxyModule,
} from "../../ignition/modules/linkedMultiQueryStableValidator";
import AuthV3ValidatorModule, {
  AuthV3ValidatorProxyModule,
} from "../../ignition/modules/authV3Validator";
import AuthV3_8_32ValidatorModule, {
  AuthV3_8_32ValidatorProxyModule,
} from "../../ignition/modules/authV3_8_32Validator";
import { transferOwnership } from "../upgrade/helpers/utils";

const { ethers, ignition } = await network.connect();

// If you want to use impersonation, set the impersonate variable to true
// With ignition we can't use impersonation, so we need to transfer ownership to the signer
// before the upgrade to test in a fork. This is done in the transferOwnership function below.
const impersonate = false;

async function main() {
  const config = getConfig();
  const deployStrategy: "basic" | "create2" =
    config.deployStrategy == "create2" ? "create2" : "basic";

  //TODO put proxyAddress and proxyAdminAddress values if using testWrapper option
  const universalVerifierOrTestWrapper: "universalVerifier" | "testWrapper" = "universalVerifier";
  const proxyAddress = "<put address of universal verifier test wrapper>";
  const proxyAdminAddress = "<put address of universal verifier test address proxy admin>";

  const [signer] = await ethers.getSigners();

  const requestValidators = [
    {
      moduleFirstImplementation: CredentialAtomicQueryMTPV2ValidatorProxyModule,
      moduleFinalImplementation: CredentialAtomicQueryMTPV2ValidatorModule,
      moduleAt: CredentialAtomicQueryMTPV2ValidatorAtModule,
      name: contractsInfo.VALIDATOR_MTP.name,
    },
    {
      moduleFirstImplementation: CredentialAtomicQuerySigV2ValidatorProxyModule,
      moduleFinalImplementation: CredentialAtomicQuerySigV2ValidatorModule,
      moduleAt: CredentialAtomicQuerySigV2ValidatorAtModule,
      name: contractsInfo.VALIDATOR_SIG.name,
    },
    {
      moduleFirstImplementation: CredentialAtomicQueryV3ValidatorProxyModule,
      moduleFinalImplementation: CredentialAtomicQueryV3ValidatorModule,
      moduleAt: CredentialAtomicQueryV3ValidatorAtModule,
      name: contractsInfo.VALIDATOR_V3.name,
    },
    {
      moduleFirstImplementation: CredentialAtomicQueryV3StableValidatorProxyModule,
      moduleFinalImplementation: CredentialAtomicQueryV3StableValidatorModule,
      moduleAt: CredentialAtomicQueryV3StableValidatorAtModule,
      name: contractsInfo.VALIDATOR_V3_STABLE.name,
    },
    {
      moduleFirstImplementation: LinkedMultiQueryValidatorProxyModule,
      moduleFinalImplementation: LinkedMultiQueryValidatorModule,
      moduleAt: LinkedMultiQueryValidatorAtModule,
      name: contractsInfo.VALIDATOR_LINKED_MULTI_QUERY.name,
    },
    {
      moduleFirstImplementation: LinkedMultiQueryStableValidatorProxyModule,
      moduleFinalImplementation: LinkedMultiQueryStableValidatorModule,
      moduleAt: LinkedMultiQueryStableValidatorAtModule,
      name: contractsInfo.VALIDATOR_LINKED_MULTI_QUERY_STABLE.name,
    },
  ];

  const authValidators = [
    {
      authMethod: "authV2",
      moduleFirstImplementation: AuthV2ValidatorProxyModule,
      moduleFinalImplementation: AuthV2ValidatorModule,
      moduleAt: AuthV2ValidatorAtModule,
      name: contractsInfo.VALIDATOR_AUTH_V2.name,
      verifierName: contractsInfo.GROTH16_VERIFIER_AUTH_V2.name,
      verificationOpts: contractsInfo.VALIDATOR_AUTH_V2.verificationOpts,
      verifierVerificationOpts: contractsInfo.GROTH16_VERIFIER_AUTH_V2.verificationOpts,
    },
    {
      authMethod: "authV3",
      moduleFirstImplementation: AuthV3ValidatorProxyModule,
      moduleFinalImplementation: AuthV3ValidatorModule,
      moduleAt: AuthV3ValidatorAtModule,
      name: contractsInfo.VALIDATOR_AUTH_V3.name,
      verifierName: contractsInfo.GROTH16_VERIFIER_AUTH_V3.name,
      verificationOpts: contractsInfo.VALIDATOR_AUTH_V3.verificationOpts,
      verifierVerificationOpts: contractsInfo.GROTH16_VERIFIER_AUTH_V3.verificationOpts,
    },
    {
      authMethod: "authV3-8-32",
      moduleFirstImplementation: AuthV3_8_32ValidatorProxyModule,
      moduleFinalImplementation: AuthV3_8_32ValidatorModule,
      moduleAt: AuthV3_8_32ValidatorAtModule,
      name: contractsInfo.VALIDATOR_AUTH_V3_8_32.name,
      verifierName: contractsInfo.GROTH16_VERIFIER_AUTH_V3_8_32.name,
      verificationOpts: contractsInfo.VALIDATOR_AUTH_V3_8_32.verificationOpts,
      verifierVerificationOpts: contractsInfo.GROTH16_VERIFIER_AUTH_V3_8_32.verificationOpts,
    },
    {
      authMethod: "ethIdentity",
      moduleFirstImplementation: EthIdentityValidatorProxyModule,
      moduleFinalImplementation: EthIdentityValidatorModule,
      moduleAt: EthIdentityValidatorAtModule,
      name: contractsInfo.VALIDATOR_ETH_IDENTITY.name,
      verificationOpts: contractsInfo.VALIDATOR_ETH_IDENTITY.verificationOpts,
    },
  ];

  let parameters = await getDeploymentParameters();
  let universalVerifier;

  if (universalVerifierOrTestWrapper === "universalVerifier") {
    const deploymentId = parameters.DeploymentId || undefined;
    const universalVerifierDeployed = await ignition.deploy(UniversalVerifierAtModule, {
      strategy: deployStrategy,
      defaultSender: await signer.getAddress(),
      parameters: parameters,
      deploymentId: deploymentId,
    });
    universalVerifier = universalVerifierDeployed.proxy;
    console.log(`Using Universal Verifier at: ${universalVerifier.target}`);

    if (impersonate) {
      console.log("Impersonating Ledger Account by ownership transfer");
      await transferOwnership(signer, {
        proxy: universalVerifierDeployed.proxy,
        proxyAdmin: universalVerifierDeployed.proxyAdmin,
      });
    }
  } else {
    parameters = Object.assign(parameters, {
      UniversalVerifierTestWrapperAtModule_ManyResponsesPerUserAndRequest: {
        proxyAddress: proxyAddress,
        proxyAdminAddress: proxyAdminAddress,
      },
    });
    const deploymentId = `chain-${await getChainId()}-many-responses-per-user-and-request`;
    const universalVerifierDeployed = await ignition.deploy(
      UniversalVerifierTestWrapperAtModule_ManyResponsesPerUserAndRequest,
      {
        strategy: deployStrategy,
        defaultSender: await signer.getAddress(),
        parameters: parameters,
        deploymentId: deploymentId,
      },
    );
    universalVerifier = universalVerifierDeployed.proxy;
    console.log(`Using Universal Verifier Test Wrapper at: ${universalVerifier.target}`);

    if (impersonate) {
      console.log("Impersonating Ledger Account by ownership transfer");
      await transferOwnership(signer, {
        proxy: universalVerifierDeployed.proxy,
        proxyAdmin: universalVerifierDeployed.proxyAdmin,
      });
    }
  }

  for (const validator of requestValidators) {
    const validatorDeployed = await ignition.deploy(validator.moduleAt, {
      strategy: deployStrategy,
      defaultSender: await signer.getAddress(),
      parameters: parameters,
    });
    if (!(await universalVerifier.isWhitelistedValidator(validatorDeployed.proxy.target))) {
      const tx = await sendContractTx(universalVerifier, "addValidatorToWhitelist", [validatorDeployed.proxy.target], {
        // sepolia, base-mainnet/testnet, bnb-testnet: 10 000 000,
        // bnb-mainnet: 100 000 000
        gasPrice: 10000000,
        // initialBaseFeePerGas: 10000000,
        // gasLimit: 500000,
      });
      console.log(
        `${validator.name} in address ${validatorDeployed.proxy.target} added to whitelisted validators`,
      );
      await tx.wait();
    } else {
      console.log(
        `${validator.name} in address ${validatorDeployed.proxy.target} already whitelisted`,
      );
    }
  }

  for (const validator of authValidators) {
    const validatorDeployed = await ignition.deploy(validator.moduleAt, {
      strategy: deployStrategy,
      defaultSender: await signer.getAddress(),
      parameters: parameters,
    });
    if (!(await universalVerifier.authMethodExists(validator.authMethod))) {
      const tx = await sendContractTx(universalVerifier, "setAuthMethod", [{
        authMethod: validator.authMethod,
        validator: validatorDeployed.proxy.target,
        params: "0x",
      }], {
        gasPrice: 10000000,
        // initialBaseFeePerGas: 10000000,
        // gasLimit: 500000,
      });
      await tx.wait();
      console.log(
        `${validator.name} in address ${validatorDeployed.proxy.target} with authMethod ${validator.authMethod} added to auth methods`,
      );
    } else {
      console.log(
        `${validator.name} in address ${validatorDeployed.proxy.target} with authMethod ${validator.authMethod} already added to auth methods`,
      );
    }
  }
  const authMethodEmbeddedAuth = "embeddedAuth";
  if (!(await universalVerifier.authMethodExists(authMethodEmbeddedAuth))) {
    const tx = await sendContractTx(universalVerifier, "setAuthMethod", [{
      authMethod: authMethodEmbeddedAuth,
      validator: contractsInfo.UNIVERSAL_VERIFIER.unifiedAddress,
      params: "0x",
    }], {
      gasPrice: 10000000,
      // initialBaseFeePerGas: 10000000,
      // gasLimit: 500000,
    });
    await tx.wait();
    console.log(`${authMethodEmbeddedAuth} added to auth methods`);
  } else {
    console.log(`${authMethodEmbeddedAuth} already added to auth methods`);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
