import { contractsInfo } from "../../../helpers/constants";
import {
  getConfig,
  getDeploymentParameters,
  linkUniversalVerifierV4,
} from "../../../helpers/helperUtils";
import StateModule, { StateBlsModule } from "../../../ignition/modules/state";
import UniversalVerifierModule from "../../../ignition/modules/universalVerifier";
import UniversalVerifierV4Module from "../../../ignition/modules/universalVerifierV4";
import IdentityTreeStoreModule from "../../../ignition/modules/identityTreeStore";
import CredentialAtomicQueryMTPV2ValidatorModule from "../../../ignition/modules/credentialAtomicQueryMTPV2Validator";
import CredentialAtomicQuerySigV2ValidatorModule from "../../../ignition/modules/credentialAtomicQuerySigV2Validator";
import CredentialAtomicQueryV3ValidatorModule from "../../../ignition/modules/credentialAtomicQueryV3Validator";
import LinkedMultiQueryValidatorModule from "../../../ignition/modules/linkedMultiQueryValidator";
import AuthV2ValidatorModule from "../../../ignition/modules/authV2Validator";
import EthIdentityValidatorModule from "../../../ignition/modules/ethIdentityValidator";
import {
  AuthV2ValidatorAtModule,
  AuthV3ValidatorAtModule,
  AuthV3_8_32ValidatorAtModule,
  Create2AddressAnchorAtModule,
  CredentialAtomicQueryMTPV2ValidatorAtModule,
  CredentialAtomicQuerySigV2ValidatorAtModule,
  CredentialAtomicQueryV3StableValidatorAtModule,
  CredentialAtomicQueryV3ValidatorAtModule,
  EthIdentityValidatorAtModule,
  IdentityTreeStoreAtModule,
  LinkedMultiQueryStableValidatorAtModule,
  LinkedMultiQueryValidatorAtModule,
  MCPaymentAtModule,
  StateAtModule,
  StateBlsAtModule,
  AuthV4ValidatorAtModule,
  AuthV4_8_32ValidatorAtModule,
  CredentialAtomicQueryV4ValidatorAtModule,
  UniversalVerifierAtModule,
  UniversalVerifierV4AtModule,
  VCPaymentAtModule,
} from "../../../ignition/modules/contractsAt";
import MCPaymentModule from "../../../ignition/modules/mcPayment";
import VCPaymentModule from "../../../ignition/modules/vcPayment";
import { network } from "hardhat";
import AuthV3ValidatorModule from "../../../ignition/modules/authV3Validator";
import AuthV3_8_32ValidatorModule from "../../../ignition/modules/authV3_8_32Validator";
import LinkedMultiQueryStableValidatorModule from "../../../ignition/modules/linkedMultiQueryStableValidator";
import CredentialAtomicQueryV3StableValidatorModule from "../../../ignition/modules/credentialAtomicQueryV3StableValidator";
import AuthV4ValidatorModule from "../../../ignition/modules/authV4Validator";
import AuthV4_8_32ValidatorModule from "../../../ignition/modules/authV4_8_32Validator";
import CredentialAtomicQueryV4ValidatorModule from "../../../ignition/modules/credentialAtomicQueryV4Validator";

const { ethers, ignition } = await network.connect();

async function main() {
  const config = getConfig();
  const deployStrategy: "basic" | "create2" =
    config.deployStrategy == "create2" ? "create2" : "basic";

  const [signer] = await ethers.getSigners();

  const parameters = await getDeploymentParameters();

  const deploymentId = parameters.DeploymentId || undefined;
  // Use the module to get the address into the deployed address registry
  await ignition.deploy(Create2AddressAnchorAtModule, {
    strategy: deployStrategy,
    defaultSender: await signer.getAddress(),
    parameters: parameters,
    deploymentId: deploymentId,
  });

  const requestValidators = [
    {
      module: CredentialAtomicQueryMTPV2ValidatorModule,
      moduleAt: CredentialAtomicQueryMTPV2ValidatorAtModule,
      contractAddress:
        parameters[`${CredentialAtomicQueryMTPV2ValidatorAtModule.id}`].proxyAddress ||
        contractsInfo.VALIDATOR_MTP.unifiedAddress,
      name: contractsInfo.VALIDATOR_MTP.name,
      isProxy: true,
    },
    {
      module: CredentialAtomicQuerySigV2ValidatorModule,
      moduleAt: CredentialAtomicQuerySigV2ValidatorAtModule,
      contractAddress:
        parameters[`${CredentialAtomicQuerySigV2ValidatorAtModule.id}`].proxyAddress ||
        contractsInfo.VALIDATOR_SIG.unifiedAddress,
      name: contractsInfo.VALIDATOR_SIG.name,
      isProxy: true,
    },
    {
      module: CredentialAtomicQueryV3ValidatorModule,
      moduleAt: CredentialAtomicQueryV3ValidatorAtModule,
      contractAddress:
        parameters[`${CredentialAtomicQueryV3ValidatorAtModule.id}`].proxyAddress ||
        contractsInfo.VALIDATOR_V3.unifiedAddress,
      name: contractsInfo.VALIDATOR_V3.name,
      isProxy: true,
    },
    {
      module: CredentialAtomicQueryV3StableValidatorModule,
      moduleAt: CredentialAtomicQueryV3StableValidatorAtModule,
      contractAddress:
        parameters[`${CredentialAtomicQueryV3StableValidatorAtModule.id}`].proxyAddress ||
        contractsInfo.VALIDATOR_V3_STABLE.unifiedAddress,
      name: contractsInfo.VALIDATOR_V3_STABLE.name,
      isProxy: true,
    },
    {
      module: LinkedMultiQueryValidatorModule,
      moduleAt: LinkedMultiQueryValidatorAtModule,
      contractAddress:
        parameters[`${LinkedMultiQueryValidatorAtModule.id}`].proxyAddress ||
        contractsInfo.VALIDATOR_LINKED_MULTI_QUERY.unifiedAddress,
      name: contractsInfo.VALIDATOR_LINKED_MULTI_QUERY.name,
      isProxy: true,
    },
    {
      module: LinkedMultiQueryStableValidatorModule,
      moduleAt: LinkedMultiQueryStableValidatorAtModule,
      contractAddress:
        parameters[`${LinkedMultiQueryStableValidatorAtModule.id}`].proxyAddress ||
        contractsInfo.VALIDATOR_LINKED_MULTI_QUERY_STABLE.unifiedAddress,
      name: contractsInfo.VALIDATOR_LINKED_MULTI_QUERY_STABLE.name,
      isProxy: true,
    },
  ];

  const authValidators = [
    {
      authMethods: [{ authMethod: "authV2", params: "0x" }],
      module: AuthV2ValidatorModule,
      moduleAt: AuthV2ValidatorAtModule,
      contractAddress:
        parameters[`${AuthV2ValidatorAtModule.id}`].proxyAddress ||
        contractsInfo.VALIDATOR_AUTH_V2.unifiedAddress,
      name: contractsInfo.VALIDATOR_AUTH_V2.name,
      isProxy: true,
    },
    {
      authMethods: [{ authMethod: "authV3", params: "0x" }],
      module: AuthV3ValidatorModule,
      moduleAt: AuthV3ValidatorAtModule,
      contractAddress:
        parameters[`${AuthV3ValidatorAtModule.id}`].proxyAddress ||
        contractsInfo.VALIDATOR_AUTH_V3.unifiedAddress,
      name: contractsInfo.VALIDATOR_AUTH_V3.name,
      isProxy: true,
    },
    {
      authMethods: [{ authMethod: "authV3-8-32", params: "0x" }],
      module: AuthV3_8_32ValidatorModule,
      moduleAt: AuthV3_8_32ValidatorAtModule,
      contractAddress:
        parameters[`${AuthV3_8_32ValidatorAtModule.id}`].proxyAddress ||
        contractsInfo.VALIDATOR_AUTH_V3_8_32.unifiedAddress,
      name: contractsInfo.VALIDATOR_AUTH_V3_8_32.name,
      isProxy: true,
    },
    {
      authMethods: [{ authMethod: "ethIdentity", params: "0x" }],
      module: EthIdentityValidatorModule,
      moduleAt: EthIdentityValidatorAtModule,
      contractAddress:
        parameters[`${EthIdentityValidatorAtModule.id}`].proxyAddress ||
        contractsInfo.VALIDATOR_ETH_IDENTITY.unifiedAddress,
      name: contractsInfo.VALIDATOR_ETH_IDENTITY.name,
      isProxy: true,
    },
  ];

  const contracts = [
    {
      module: StateModule,
      moduleAt: StateAtModule,
      contractAddress:
        parameters[`${StateAtModule.id}`].proxyAddress || contractsInfo.STATE.unifiedAddress,
      name: contractsInfo.STATE.name,
      isProxy: true,
    },
    {
      module: UniversalVerifierModule,
      moduleAt: UniversalVerifierAtModule,
      contractAddress:
        parameters[`${UniversalVerifierAtModule.id}`].proxyAddress ||
        contractsInfo.UNIVERSAL_VERIFIER.unifiedAddress,
      name: contractsInfo.UNIVERSAL_VERIFIER.name,
      isProxy: true,
    },
    {
      module: IdentityTreeStoreModule,
      moduleAt: IdentityTreeStoreAtModule,
      contractAddress:
        parameters[`${IdentityTreeStoreAtModule.id}`].proxyAddress ||
        contractsInfo.IDENTITY_TREE_STORE.unifiedAddress,
      name: contractsInfo.IDENTITY_TREE_STORE.name,
      isProxy: true,
    },
    {
      module: VCPaymentModule,
      moduleAt: VCPaymentAtModule,
      contractAddress:
        parameters[`${VCPaymentAtModule.id}`].proxyAddress ||
        contractsInfo.VC_PAYMENT.unifiedAddress,
      name: contractsInfo.VC_PAYMENT.name,
      isProxy: true,
    },
    {
      module: MCPaymentModule,
      moduleAt: MCPaymentAtModule,
      contractAddress:
        parameters[`${MCPaymentAtModule.id}`].proxyAddress ||
        contractsInfo.MC_PAYMENT.unifiedAddress,
      name: contractsInfo.MC_PAYMENT.name,
      isProxy: true,
    },
    ...requestValidators,
    ...authValidators,
    // BLS12-381 stack. It goes into UniversalVerifierV4, not UniversalVerifier: that one binds an
    // auth challenge to the sender only for authV2, authV3 and authV3-8-32, so anyone could replay
    // an authV4 proof, and it hands cross-chain proofs to the BN254 State.
    {
      module: StateBlsModule,
      moduleAt: StateBlsAtModule,
      contractAddress:
        parameters[`${StateBlsAtModule.id}`].proxyAddress || contractsInfo.STATE_BLS.unifiedAddress,
      name: contractsInfo.STATE_BLS.name,
      isProxy: true,
    },
    {
      module: AuthV4ValidatorModule,
      moduleAt: AuthV4ValidatorAtModule,
      contractAddress:
        parameters[`${AuthV4ValidatorAtModule.id}`].proxyAddress ||
        contractsInfo.VALIDATOR_AUTH_V4.unifiedAddress,
      name: contractsInfo.VALIDATOR_AUTH_V4.name,
      isProxy: true,
    },
    {
      module: AuthV4_8_32ValidatorModule,
      moduleAt: AuthV4_8_32ValidatorAtModule,
      contractAddress:
        parameters[`${AuthV4_8_32ValidatorAtModule.id}`].proxyAddress ||
        contractsInfo.VALIDATOR_AUTH_V4_8_32.unifiedAddress,
      name: contractsInfo.VALIDATOR_AUTH_V4_8_32.name,
      isProxy: true,
    },
    {
      module: CredentialAtomicQueryV4ValidatorModule,
      moduleAt: CredentialAtomicQueryV4ValidatorAtModule,
      contractAddress:
        parameters[`${CredentialAtomicQueryV4ValidatorAtModule.id}`].proxyAddress ||
        contractsInfo.VALIDATOR_V4.unifiedAddress,
      name: contractsInfo.VALIDATOR_V4.name,
      isProxy: true,
    },
    {
      module: UniversalVerifierV4Module,
      moduleAt: UniversalVerifierV4AtModule,
      contractAddress:
        parameters[`${UniversalVerifierV4AtModule.id}`].proxyAddress ||
        contractsInfo.UNIVERSAL_VERIFIER_V4.unifiedAddress,
      name: contractsInfo.UNIVERSAL_VERIFIER_V4.name,
      isProxy: true,
    },
  ];

  for (const contract of contracts) {
    console.log(`Deploying ${contract.name}...`);
    try {
      const deployedContract: any = await ignition.deploy(contract.module, {
        strategy: deployStrategy,
        defaultSender: await signer.getAddress(),
        parameters: parameters,
        deploymentId: deploymentId,
      });
      console.log(
        `${contract.name} deployed to: ${contract.isProxy ? deployedContract.proxy.target : contract.contractAddress}`,
      );
    } catch (e: any) {
      if (!e.message.includes("bytecodes have been changed")) {
        throw e;
      }
    }
  }

  // get UniversalVerifier contract
  const universalVerifier = (
    await ignition.deploy(UniversalVerifierAtModule, {
      strategy: deployStrategy,
      defaultSender: await signer.getAddress(),
      parameters: parameters,
      deploymentId: deploymentId,
    })
  ).proxy;

  for (const validator of requestValidators) {
    const validatorDeployed = await ignition.deploy(validator.moduleAt, {
      strategy: deployStrategy,
      defaultSender: await signer.getAddress(),
      parameters: parameters,
      deploymentId: deploymentId,
    });
    if (!(await universalVerifier.isWhitelistedValidator(validatorDeployed.proxy.target))) {
      const tx = await universalVerifier.addValidatorToWhitelist(validatorDeployed.proxy.target);
      await tx.wait();
      console.log(
        `${validator.name} in address ${validatorDeployed.proxy.target} added to whitelisted validators`,
      );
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
      deploymentId: deploymentId,
    });

    for (const { authMethod, params } of validator.authMethods) {
      if (!(await universalVerifier.authMethodExists(authMethod))) {
        const tx = await universalVerifier.setAuthMethod({
          authMethod: authMethod,
          validator: validatorDeployed.proxy.target,
          params: params,
        });
        await tx.wait();
        console.log(
          `${validator.name} in address ${validatorDeployed.proxy.target} with authMethod ${authMethod} added to auth methods`,
        );
      } else {
        console.log(
          `${validator.name} in address ${validatorDeployed.proxy.target} with authMethod ${authMethod} already added to auth methods`,
        );
      }
    }
  }

  const authMethodEmbeddedAuth = "embeddedAuth";
  if (!(await universalVerifier.authMethodExists(authMethodEmbeddedAuth))) {
    const tx = await universalVerifier.setAuthMethod({
      authMethod: authMethodEmbeddedAuth,
      validator: contractsInfo.UNIVERSAL_VERIFIER.unifiedAddress,
      params: "0x",
    });
    await tx.wait();
    console.log(`${authMethodEmbeddedAuth} added to auth methods`);
  } else {
    console.log(`${authMethodEmbeddedAuth} already added to auth methods`);
  }

  async function proxyAt(module: any): Promise<any> {
    const { proxy } = await ignition.deploy(module, {
      strategy: deployStrategy,
      defaultSender: await signer.getAddress(),
      parameters: parameters,
      deploymentId: deploymentId,
    });
    return proxy;
  }

  await linkUniversalVerifierV4(await proxyAt(UniversalVerifierV4AtModule), {
    credentialAtomicQueryV4: (await proxyAt(CredentialAtomicQueryV4ValidatorAtModule)).target,
    authV4: (await proxyAt(AuthV4ValidatorAtModule)).target,
    authV4_8_32: (await proxyAt(AuthV4_8_32ValidatorAtModule)).target,
    ethIdentity: (await proxyAt(EthIdentityValidatorAtModule)).target,
  });
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
