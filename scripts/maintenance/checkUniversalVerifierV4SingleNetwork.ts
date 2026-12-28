// Submits real credentialAtomicQueryV4OnChain proofs to UniversalVerifierV4 and reads the result
// back. It also checks that the same proof reverts for any other account.
//
// Everything is taken from --network: the node URL from that network's config, and the contract
// addresses from ignition/modules/params/chain-<its chain id>.json.
//
// Deploy the V4 stack first (deployLibrariesBls, deployStateBls, deployValidatorsBls,
// deployUniversalVerifierV4, linkValidatorsToUniversalVerifierV4), then:
//   npx hardhat run scripts/maintenance/checkUniversalVerifierV4SingleNetwork.ts --network localhost
//
// Any other network works too, but the script writes to the live verifier and funds two throwaway
// accounts per circuit, so off a local node it refuses until CHECK_FUND_AMOUNT names the amount of
// native token each may have, e.g. CHECK_FUND_AMOUNT=0.05 ... --network billions-testnet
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

// Set only to run off a local node, where the throwaway accounts hold real native token
const FUND_AMOUNT = process.env.CHECK_FUND_AMOUNT;

// The URL of the network given on the command line. It has to come from here rather than from
// testVerifier's chain-id switch, which reads a *_RPC_URL from .env: against a fork of a public
// chain that switch returns the public chain, and the check would silently run on the wrong one.
async function getRpcUrl() {
  if (networkConfig.type !== "http") {
    throw new Error(`--network ${networkName} is not an http network. Use --network localhost.`);
  }
  const rpcUrl = await networkConfig.url.getUrl();
  if (!["localhost", "127.0.0.1"].includes(new URL(rpcUrl).hostname) && !FUND_AMOUNT) {
    throw new Error(
      `${networkName} is not a local node. This script sets requests on the live verifier and ` +
        `funds throwaway accounts. Set CHECK_FUND_AMOUNT to the native amount each may hold ` +
        `(e.g. CHECK_FUND_AMOUNT=0.05) to run it there anyway.`,
    );
  }
  return rpcUrl;
}

// A new account per run, funded by the node: no private key is needed and no earlier proof is reused
async function createFundedWallet(rpcUrl: string) {
  const wallet = Wallet.createRandom().connect(new JsonRpcProvider(rpcUrl));
  const [funder] = await ethers.getSigners();
  const value = parseEther(FUND_AMOUNT ?? "1");
  await (await funder.sendTransaction({ to: wallet.address, value })).wait();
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
  const rpcUrl = await getRpcUrl();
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
