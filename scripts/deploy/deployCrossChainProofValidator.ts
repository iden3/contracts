import {
  getChainId,
  getConfig,
  getDeploymentParameters,
  getStateContractAddress,
  Logger,
  sendContractTx,
  verifyContract,
} from "../../helpers/helperUtils";
import {
  chainIdInfoMap,
  LEGACY_ORACLE_SIGNING_ADDRESS_HARDHAT,
  LEGACY_ORACLE_SIGNING_ADDRESS_PRODUCTION,
} from "../../helpers/constants";
import { network } from "hardhat";
import { CrossChainProofValidatorModule } from "../../ignition";
import { transferOwnership } from "../upgrade/helpers/utils";
import { StateAtModule } from "../../ignition/modules/contractsAt";

// If you want to use impersonation, set the impersonate variable to true
// With ignition we can't use impersonation, so we need to transfer ownership to the signer
// before the upgrade to test in a fork. This is done in the transferOwnership function below.
const impersonate = false;

const { ethers, ignition } = await network.connect();

async function main() {
  const chainId = await getChainId();
  const oracleSigningAddress = chainIdInfoMap.get(chainId)?.oracleSigningAddress;

  const params: any = {
    CrossChainProofValidatorModule: {
      domainName: "StateInfo",
      signatureVersion: "1",
      oracleSigningAddress: oracleSigningAddress,
    },
  };

  const validator = (
    await ignition.deploy(CrossChainProofValidatorModule, {
      parameters: params,
      deploymentId: `chain-${await getChainId()}-NewCrossChainProofValidator`, // Change this for new deployment
      // if the deployment already exists in the network
    })
  ).crossChainProofValidator;

  await verifyContract(await validator.getAddress(), {
    constructorArgsImplementation: ["StateInfo", "1", oracleSigningAddress],
    libraries: {},
  });

  const legacySigningAddress =
    chainId === 31337
      ? LEGACY_ORACLE_SIGNING_ADDRESS_HARDHAT
      : LEGACY_ORACLE_SIGNING_ADDRESS_PRODUCTION;
  const tx = await sendContractTx(validator, "setLegacyOracleSigningAddress", [
    legacySigningAddress,
  ]);
  await tx.wait();
  Logger.success(`Legacy Oracle signing address set to: ${legacySigningAddress}`);

  const stateContractAddress = await getStateContractAddress(chainId);
  const state = await ethers.getContractAt("State", stateContractAddress);

  if (impersonate) {
    const config = getConfig();
    const deployStrategy: "basic" | "create2" =
      config.deployStrategy == "create2" ? "create2" : "basic";
    const [signer] = await ethers.getSigners();
    const parameters = await getDeploymentParameters();
    const deploymentId = parameters.DeploymentId || undefined;

    const stateDeployed = await ignition.deploy(StateAtModule, {
      strategy: deployStrategy,
      defaultSender: await signer.getAddress(),
      parameters: parameters,
      deploymentId: deploymentId,
    });

    console.log("Impersonating Ledger Account by ownership transfer");
    await transferOwnership(signer, {
      proxy: stateDeployed.proxy,
      proxyAdmin: stateDeployed.proxyAdmin,
    });
  }

  const tx2 = await sendContractTx(state, "setCrossChainProofValidator", [
    await validator.getAddress(),
  ]);
  await tx2.wait();

  Logger.success(
    `CrossChainProofValidator set to: ${await validator.getAddress()} in State contract: ${stateContractAddress}`,
  );
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
