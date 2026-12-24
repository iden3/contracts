import {
  getConfig,
  getDeploymentParameters,
  verifyContract,
  writeDeploymentParameters,
} from "../../helpers/helperUtils";
import { contractsInfo } from "../../helpers/constants";
import AuthV4ValidatorModule, {
  AuthV4ValidatorProxyModule,
} from "../../ignition/modules/authV4Validator";
import AuthV4_8_32ValidatorModule, {
  AuthV4_8_32ValidatorProxyModule,
} from "../../ignition/modules/authV4_8_32Validator";
import CredentialAtomicQueryV4ValidatorModule, {
  CredentialAtomicQueryV4ValidatorProxyModule,
} from "../../ignition/modules/credentialAtomicQueryV4Validator";
import { network } from "hardhat";

const { ethers, ignition } = await network.connect();

// The validators only store the StateBls address, so initialize accepts any address. The params
// files can name the StateBls address before anything is deployed there.
async function checkStateBlsDeployed(address: string) {
  const stateBls = await ethers.getContractAt(contractsInfo.STATE_BLS.name, address);
  try {
    await stateBls.getVerifierBls();
  } catch (error) {
    throw new Error(`No StateBls at ${address}. Run deployStateBls.ts first.`, { cause: error });
  }
}

async function main() {
  const config = getConfig();
  const deployStrategy: "basic" | "create2" =
    config.deployStrategy == "create2" ? "create2" : "basic";

  const [signer] = await ethers.getSigners();
  const parameters = await getDeploymentParameters();
  const deploymentId = parameters.DeploymentId || undefined;

  await checkStateBlsDeployed(parameters.StateBlsAtModule.proxyAddress);

  // verifiers[].key is the name the first implementation module returns the verifier under.
  const requestValidators = [
    {
      moduleFirstImplementation: CredentialAtomicQueryV4ValidatorProxyModule,
      moduleFinalImplementation: CredentialAtomicQueryV4ValidatorModule,
      name: contractsInfo.VALIDATOR_V4.name,
      verificationOpts: contractsInfo.VALIDATOR_V4.verificationOpts,
      verifiers: [
        { key: "groth16VerifierV4", info: contractsInfo.GROTH16_VERIFIER_V4 },
        {
          key: "groth16VerifierV4_16_16_64_16_32",
          info: contractsInfo.GROTH16_VERIFIER_V4_16_16_64_16_32,
        },
      ],
    },
  ];

  const authValidators = [
    {
      moduleFirstImplementation: AuthV4ValidatorProxyModule,
      moduleFinalImplementation: AuthV4ValidatorModule,
      name: contractsInfo.VALIDATOR_AUTH_V4.name,
      verificationOpts: contractsInfo.VALIDATOR_AUTH_V4.verificationOpts,
      verifiers: [{ key: "groth16Verifier", info: contractsInfo.GROTH16_VERIFIER_AUTH_V4 }],
    },
    {
      moduleFirstImplementation: AuthV4_8_32ValidatorProxyModule,
      moduleFinalImplementation: AuthV4_8_32ValidatorModule,
      name: contractsInfo.VALIDATOR_AUTH_V4_8_32.name,
      verificationOpts: contractsInfo.VALIDATOR_AUTH_V4_8_32.verificationOpts,
      verifiers: [{ key: "groth16Verifier", info: contractsInfo.GROTH16_VERIFIER_AUTH_V4_8_32 }],
    },
  ];

  for (const validatorContract of [...requestValidators, ...authValidators]) {
    // First implementation
    const deployment = await ignition.deploy(validatorContract.moduleFirstImplementation as any, {
      strategy: deployStrategy,
      defaultSender: await signer.getAddress(),
      parameters: parameters,
      deploymentId: deploymentId,
    });
    parameters[validatorContract.name.concat("AtModule")] = {
      proxyAddress: deployment.proxy.target,
      proxyAdminAddress: deployment.proxyAdmin.target,
    };
    parameters[validatorContract.name.concat("NewImplementationAtModule")] = {
      contractAddress: deployment.newImplementation.target,
    };
    for (const { key, info } of validatorContract.verifiers) {
      parameters[info.name.concat("AtModule")] = {
        contractAddress: deployment[key].target,
      };
      console.log(`${info.name} deployed to: ${deployment[key].target}`);
    }

    // Final implementation
    await ignition.deploy(validatorContract.moduleFinalImplementation as any, {
      strategy: deployStrategy,
      defaultSender: await signer.getAddress(),
      parameters: parameters,
      deploymentId: deploymentId,
    });

    console.log(`${validatorContract.name} deployed to: ${deployment.proxy.target}`);

    await verifyContract(deployment.proxy.target, validatorContract.verificationOpts);
    for (const { key, info } of validatorContract.verifiers) {
      await verifyContract(deployment[key].target, info.verificationOpts);
    }
    await verifyContract(deployment.newImplementation.target, {
      constructorArgsImplementation: [],
      libraries: {},
    });
  }

  await writeDeploymentParameters(parameters);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
