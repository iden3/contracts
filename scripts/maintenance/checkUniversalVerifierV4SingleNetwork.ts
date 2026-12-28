// Submits real credentialAtomicQueryV4OnChain proofs to UniversalVerifierV4 on a local node and
// reads the result back. It also checks that the same proof reverts for any other account.
//
// Deploy the V4 stack first (deployLibrariesBls, deployStateBls, deployValidatorsBls,
// deployUniversalVerifierV4, linkValidatorsToUniversalVerifierV4), then:
//   npx hardhat run scripts/maintenance/checkUniversalVerifierV4SingleNetwork.ts --network localhost
import { AbiCoder, Contract, JsonRpcProvider, parseEther, Wallet } from "ethers";
import { network } from "hardhat";
import { contractsInfo } from "../../helpers/constants";
import { getDeploymentParameters, Logger } from "../../helpers/helperUtils";
import {
  setZKPRequest_KYCAgeCredential,
  submitZKPResponses_KYCAgeCredential,
} from "../upgrade/verifiers/helpers/testVerifier";

const { ethers, networkName, networkConfig } = await network.connect();

// The base circuit goes second: it first publishes an issuer state transition on StateBls
const VERIFIER_TYPES = ["v4_16_16_64_16_32", "v4"] as const;

async function getLocalRpcUrl() {
  if (networkConfig.type !== "http") {
    throw new Error("Run with --network localhost");
  }
  const rpcUrl = await networkConfig.url.getUrl();
  if (!["localhost", "127.0.0.1"].includes(new URL(rpcUrl).hostname)) {
    throw new Error(`This script funds throwaway accounts, so it runs on a local node only`);
  }
  return rpcUrl;
}

// A new account per run, funded by the node: no private key is needed and no earlier proof is reused
async function createFundedWallet(rpcUrl: string) {
  const wallet = Wallet.createRandom().connect(new JsonRpcProvider(rpcUrl));
  const [funder] = await ethers.getSigners();
  await (await funder.sendTransaction({ to: wallet.address, value: parseEther("1") })).wait();
  return wallet;
}

function check(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(message);
  }
  Logger.success(message);
}

async function testVerification(
  verifier: Contract,
  validator: Contract,
  rpcUrl: string,
  verifierType: (typeof VERIFIER_TYPES)[number],
) {
  const requestId = await setZKPRequest_KYCAgeCredential(
    verifier,
    await validator.getAddress(),
    verifierType,
  );

  const sender = await createFundedWallet(rpcUrl);
  const { txHash, userId, issuerId } = await submitZKPResponses_KYCAgeCredential(
    requestId,
    verifier,
    verifierType,
    { signer: sender, rpcUrl, stateContractAddress: await verifier.getStateAddress() },
  );

  const tx = (await sender.provider!.getTransaction(txHash))!;
  const receipt = (await sender.provider!.getTransactionReceipt(txHash))!;
  const [, responses] = verifier.interface.parseTransaction(tx)!.args;
  const [circuitId] = AbiCoder.defaultAbiCoder().decode(["string"], responses[0].metadata);
  console.log(
    `Transaction ${txHash}: block ${receipt.blockNumber}, gas used ${receipt.gasUsed}, ` +
      `sender ${sender.address}, circuit ${circuitId}`,
  );

  check(receipt.status === 1, "The transaction succeeded");
  check(
    await verifier.isRequestProofVerified(sender.address, requestId),
    `isRequestProofVerified is true for request ${requestId}`,
  );
  const fields = Object.fromEntries(
    (await verifier.getResponseFields(requestId, sender.address)).map((f: any) => [
      f.name,
      f.value,
    ]),
  );
  console.log("Response fields:", fields);
  check(fields.userID === userId, "userID is the profile DID that holds the credential");
  check(fields.issuerID === issuerId, "issuerID is the DID that issued it");
  check(fields.isEmbeddedAuthVerified === 1n, "isEmbeddedAuthVerified is 1");

  // Negative control: the same calldata from another account
  const stranger = await createFundedWallet(rpcUrl);
  let revertData: string | undefined;
  try {
    await stranger.sendTransaction({ to: tx.to, data: tx.data });
  } catch (error: any) {
    revertData = error.data;
    if (!revertData) {
      throw error;
    }
  }
  const revert = revertData && validator.interface.parseError(revertData);
  check(
    !!revert && revert.name === "ChallengeShouldMatchTheSender",
    `The same proof from ${stranger.address} reverts with ChallengeShouldMatchTheSender()`,
  );
  check(
    !(await verifier.isRequestProofVerified(stranger.address, requestId)),
    "The other account is not verified",
  );
}

async function main() {
  const rpcUrl = await getLocalRpcUrl();
  const parameters = await getDeploymentParameters();
  const verifierAddress = parameters.UniversalVerifierV4AtModule.proxyAddress;
  const validatorAddress = parameters.CredentialAtomicQueryV4ValidatorAtModule.proxyAddress;

  console.log(
    `\nChecking UniversalVerifierV4 verification on ${networkName} with address ${verifierAddress}...`,
  );

  for (const address of [verifierAddress, validatorAddress]) {
    if ((await ethers.provider.getCode(address)) === "0x") {
      throw new Error(`No contract at ${address}. Deploy the V4 stack first.`);
    }
  }

  const verifier = await ethers.getContractAt(
    contractsInfo.UNIVERSAL_VERIFIER_V4.name,
    verifierAddress,
  );
  const validator = await ethers.getContractAt(contractsInfo.VALIDATOR_V4.name, validatorAddress);

  for (const verifierType of VERIFIER_TYPES) {
    await testVerification(verifier, validator, rpcUrl, verifierType);
  }

  Logger.success(`${networkName} UniversalVerifierV4 onchain ${verifierAddress} verified`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    Logger.error(`${networkName} UniversalVerifierV4 not verified`);
    process.exit(1);
  });
