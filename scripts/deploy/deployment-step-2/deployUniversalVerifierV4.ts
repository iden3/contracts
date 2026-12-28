import {
  checkStateBlsDeployed,
  getConfig,
  getDeploymentParameters,
} from "../../../helpers/helperUtils";
import { contractsInfo } from "../../../helpers/constants";
import UniversalVerifierV4Module from "../../../ignition/modules/universalVerifierV4";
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

  // Final implementation
  const { universalVerifier } = await ignition.deploy(UniversalVerifierV4Module, {
    strategy: deployStrategy,
    defaultSender: await signer.getAddress(),
    parameters: parameters,
    deploymentId: deploymentId,
  });

  console.log(
    `${contractsInfo.UNIVERSAL_VERIFIER_V4.name} deployed to: ${universalVerifier.target}`,
  );
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
