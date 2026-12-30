import {
  getConfig,
  getDeploymentParameters,
  isContract,
  verifyContract,
  writeDeploymentParameters,
} from "../../../helpers/helperUtils";
import { contractsInfo } from "../../../helpers/constants";
import {
  UniversalVerifierV4FinalImplementationModule,
  UniversalVerifierV4ProxyFirstImplementationModule,
} from "../../../ignition/modules/universalVerifierV4";
import { UniversalVerifierV4NewImplementationAtModule } from "../../../ignition/modules/contractsAt";
import { network } from "hardhat";

const { ethers, ignition } = await network.connect();

async function main() {
  const config = getConfig();
  const deployStrategy: "basic" | "create2" =
    config.deployStrategy == "create2" ? "create2" : "basic";

  const [signer] = await ethers.getSigners();
  const parameters = await getDeploymentParameters();
  const deploymentId = parameters.DeploymentId || undefined;

  let newImplementation: any;
  const recorded = parameters.UniversalVerifierV4NewImplementationAtModule?.contractAddress;

  if (!(await isContract(recorded))) {
    // New implementation and its own verifier library
    let verifierLib: any;
    ({ newImplementation, verifierLib } = await ignition.deploy(
      UniversalVerifierV4FinalImplementationModule,
      {
        strategy: "basic",
        defaultSender: await signer.getAddress(),
        parameters: parameters,
        deploymentId: deploymentId,
      },
    ));
    console.log(`VerifierLib deployed to: ${verifierLib.target}`);
    console.log(
      `${contractsInfo.UNIVERSAL_VERIFIER_V4.name} new implementation deployed to: ${newImplementation.target}`,
    );
    await verifyContract(verifierLib.target, contractsInfo.VERIFIER_LIB.verificationOpts);
  } else {
    console.log(
      `${contractsInfo.UNIVERSAL_VERIFIER_V4.name} new implementation already deployed to: ${recorded}`,
    );
    // Use the module to get the address into the deployed address registry
    newImplementation = (
      await ignition.deploy(UniversalVerifierV4NewImplementationAtModule, {
        strategy: deployStrategy,
        defaultSender: await signer.getAddress(),
        parameters: parameters,
        deploymentId: deploymentId,
      })
    ).contract;
  }

  // First implementation with proxy admin owner address
  const { proxyAdmin, proxy } = await ignition.deploy(
    UniversalVerifierV4ProxyFirstImplementationModule,
    {
      strategy: deployStrategy,
      defaultSender: await signer.getAddress(),
      parameters: parameters,
      deploymentId: deploymentId,
    },
  );

  parameters.UniversalVerifierV4AtModule = {
    proxyAddress: proxy.target,
    proxyAdminAddress: proxyAdmin.target,
  };
  parameters.UniversalVerifierV4NewImplementationAtModule = {
    contractAddress: newImplementation.target,
  };

  console.log(`${contractsInfo.UNIVERSAL_VERIFIER_V4.name} proxy deployed to: ${proxy.target}`);

  await verifyContract(proxy.target, contractsInfo.UNIVERSAL_VERIFIER_V4.verificationOpts);
  await verifyContract(newImplementation.target, {
    constructorArgsImplementation: [],
    libraries: {},
  });

  await writeDeploymentParameters(parameters);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
