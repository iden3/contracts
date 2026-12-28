import {
  checkStateBlsDeployed,
  getConfig,
  getDeploymentParameters,
  verifyContract,
  writeDeploymentParameters,
} from "../../helpers/helperUtils";
import { contractsInfo } from "../../helpers/constants";
import UniversalVerifierV4Module, {
  UniversalVerifierV4FinalImplementationModule,
  UniversalVerifierV4ProxyModule,
} from "../../ignition/modules/universalVerifierV4";
import { network } from "hardhat";

const { ethers, ignition } = await network.connect();

async function main() {
  const config = getConfig();
  const deployStrategy: "basic" | "create2" =
    config.deployStrategy == "create2" ? "create2" : "basic";

  const [signer] = await ethers.getSigners();
  const parameters = await getDeploymentParameters();
  const deploymentId = parameters.DeploymentId || undefined;

  await checkStateBlsDeployed(parameters.StateBlsAtModule.proxyAddress);

  // Only the proxy needs a unified address. See the module for why this one is "basic".
  await ignition.deploy(UniversalVerifierV4FinalImplementationModule, {
    strategy: "basic",
    defaultSender: await signer.getAddress(),
    parameters: parameters,
    deploymentId: deploymentId,
  });

  // First implementation
  const { proxy, proxyAdmin, verifierLib, newImplementation } = await ignition.deploy(
    UniversalVerifierV4ProxyModule,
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

  // Final implementation
  await ignition.deploy(UniversalVerifierV4Module, {
    strategy: deployStrategy,
    defaultSender: await signer.getAddress(),
    parameters: parameters,
    deploymentId: deploymentId,
  });

  console.log(`${contractsInfo.UNIVERSAL_VERIFIER_V4.name} deployed to: ${proxy.target}`);

  await verifyContract(
    await proxy.getAddress(),
    contractsInfo.UNIVERSAL_VERIFIER_V4.verificationOpts,
  );
  await verifyContract(await verifierLib.getAddress(), contractsInfo.VERIFIER_LIB.verificationOpts);

  await writeDeploymentParameters(parameters);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
