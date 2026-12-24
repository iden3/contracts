import {
  getConfig,
  getDefaultIdType,
  getDeploymentParameters,
  verifyContract,
  writeDeploymentParameters,
} from "../../helpers/helperUtils";
import { contractsInfo } from "../../helpers/constants";
import { StateBlsModule, StateBlsProxyModule } from "../../ignition/modules/state";
import { network } from "hardhat";

const { ethers, ignition } = await network.connect();

async function main() {
  const config = getConfig();
  const deployStrategy: "basic" | "create2" =
    config.deployStrategy == "create2" ? "create2" : "basic";

  const [signer] = await ethers.getSigners();
  const parameters = await getDeploymentParameters();
  const deploymentId = parameters.DeploymentId || undefined;

  parameters.StateBlsProxyFinalImplementationModule.defaultIdType = (
    await getDefaultIdType()
  ).defaultIdType;

  // First implementation
  const {
    proxy,
    proxyAdmin,
    newImplementation,
    groth16Verifier,
    stateLib,
    crossChainProofValidator,
  } = await ignition.deploy(StateBlsProxyModule, {
    strategy: deployStrategy,
    defaultSender: await signer.getAddress(),
    parameters: parameters,
    deploymentId: deploymentId,
  });

  parameters.StateBlsAtModule = {
    proxyAddress: proxy.target,
    proxyAdminAddress: proxyAdmin.target,
  };
  parameters.StateBlsNewImplementationAtModule = {
    contractAddress: newImplementation.target,
  };
  parameters.Groth16VerifierStateTransitionV4AtModule = {
    contractAddress: groth16Verifier.target,
  };
  parameters.CrossChainProofValidatorBlsAtModule = {
    contractAddress: crossChainProofValidator.target,
  };

  // Final implementation. It also gives StateBls its BLS12-381 transition verifier.
  await ignition.deploy(StateBlsModule, {
    strategy: deployStrategy,
    defaultSender: await signer.getAddress(),
    parameters: parameters,
    deploymentId: deploymentId,
  });

  console.log(`CrossChainProofValidator deployed to: ${crossChainProofValidator.target}`);
  console.log(`Groth16VerifierStateTransitionV4 deployed to: ${groth16Verifier.target}`);
  console.log(`StateLib deployed to: ${stateLib.target}`);
  console.log(`StateBls deployed to: ${proxy.target}`);

  // if the state contract already exists we won't have new contracts deployed
  // to verify and to save the output
  if (groth16Verifier && stateLib && crossChainProofValidator) {
    await verifyContract(await proxy.getAddress(), contractsInfo.STATE_BLS.verificationOpts);
    await verifyContract(
      await groth16Verifier.getAddress(),
      contractsInfo.GROTH16_VERIFIER_STATE_TRANSITION_V4.verificationOpts,
    );
    await verifyContract(await stateLib.getAddress(), contractsInfo.STATE_LIB.verificationOpts);
    await verifyContract(
      await crossChainProofValidator.getAddress(),
      contractsInfo.CROSS_CHAIN_PROOF_VALIDATOR.verificationOpts,
    );
  }

  await writeDeploymentParameters(parameters);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
