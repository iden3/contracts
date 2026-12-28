import { getDeploymentParameters, linkUniversalVerifierV4 } from "../../helpers/helperUtils";
import { contractsInfo } from "../../helpers/constants";
import { network } from "hardhat";

const { ethers } = await network.connect();

// Reads the addresses straight from the params file. An Ignition contractAt module would record them
// in the journal even when nothing is deployed there yet, and a later deployment would then clash.
async function main() {
  const parameters = await getDeploymentParameters();

  const universalVerifier = await ethers.getContractAt(
    contractsInfo.UNIVERSAL_VERIFIER_V4.name,
    parameters.UniversalVerifierV4AtModule.proxyAddress,
  );
  console.log(`Using Universal Verifier V4 at: ${universalVerifier.target}`);

  await linkUniversalVerifierV4(universalVerifier, {
    credentialAtomicQueryV4: parameters.CredentialAtomicQueryV4ValidatorAtModule.proxyAddress,
    authV4: parameters.AuthV4ValidatorAtModule.proxyAddress,
    authV4_8_32: parameters.AuthV4_8_32ValidatorAtModule.proxyAddress,
    ethIdentity: parameters.EthIdentityValidatorAtModule.proxyAddress,
  });
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
