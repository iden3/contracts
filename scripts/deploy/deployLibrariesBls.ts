import {
  getConfig,
  getDeploymentParameters,
  verifyContract,
  writeDeploymentParameters,
} from "../../helpers/helperUtils";
import { contractsInfo } from "../../helpers/constants";
import {
  PoseidonBls1Module,
  PoseidonBls2Module,
  PoseidonBls3Module,
  SmtLibBlsModule,
} from "../../ignition/modules/libraries";
import { network } from "hardhat";

const { ethers, ignition } = await network.connect();

async function main() {
  const config = getConfig();
  const deployStrategy: "basic" | "create2" =
    config.deployStrategy == "create2" ? "create2" : "basic";

  const [signer] = await ethers.getSigners();
  const parameters = await getDeploymentParameters();
  const deploymentId = parameters.DeploymentId || undefined;

  // StateBls links Poseidon 1. SmtLib links Poseidon 2 and 3, so it must come after them.
  const contracts = [
    {
      module: PoseidonBls1Module,
      name: contractsInfo.POSEIDON_BLS_1.name,
      paramName: "PoseidonBls1AtModule",
    },
    {
      module: PoseidonBls2Module,
      name: contractsInfo.POSEIDON_BLS_2.name,
      paramName: "PoseidonBls2AtModule",
    },
    {
      module: PoseidonBls3Module,
      name: contractsInfo.POSEIDON_BLS_3.name,
      paramName: "PoseidonBls3AtModule",
    },
    {
      module: SmtLibBlsModule,
      name: contractsInfo.SMT_LIB_BLS.name,
      verificationOpts: contractsInfo.SMT_LIB_BLS.verificationOpts,
      paramName: "SmtLibBlsAtModule",
    },
  ];

  for (const contract of contracts) {
    const deployment = await ignition.deploy(contract.module, {
      strategy: deployStrategy,
      defaultSender: await signer.getAddress(),
      parameters: parameters,
      deploymentId: deploymentId,
    });
    parameters[contract.paramName] = {
      contractAddress: deployment[Object.keys(deployment)[0]].target,
    };
    console.log(`${contract.name} deployed to: ${deployment[Object.keys(deployment)[0]].target}`);

    if (contract.verificationOpts) {
      await verifyContract(
        await deployment[Object.keys(deployment)[0]].getAddress(),
        contract.verificationOpts,
      );
    }
  }
  await writeDeploymentParameters(parameters);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
