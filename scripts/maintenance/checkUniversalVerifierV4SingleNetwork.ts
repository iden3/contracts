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

const LOCAL_HOSTS = ["localhost", "127.0.0.1"];

const isLocal = (rpcUrl: string) => LOCAL_HOSTS.includes(new URL(rpcUrl).hostname);

// The URL of the network given on the command line. It has to come from here rather than from
// testVerifier's chain-id switch, which reads a *_RPC_URL from .env: against a fork of a public
// chain that switch returns the public chain, and the check would silently run on the wrong one.
async function getRpcUrl() {
  if (networkConfig.type !== "http") {
    throw new Error(`--network ${networkName} is not an http network. Use --network localhost.`);
  }
  const rpcUrl = await networkConfig.url.getUrl();
  if (!isLocal(rpcUrl) && !FUND_AMOUNT) {
    throw new Error(
      `${networkName} is not a local node. This script sets requests on the live verifier and ` +
        `funds throwaway accounts. Set CHECK_FUND_AMOUNT to the native amount each may hold ` +
        `(e.g. CHECK_FUND_AMOUNT=0.05) to run it there anyway.`,
    );
  }
  return rpcUrl;
}

// A forked node starts at the forked block's timestamp and then advances only as blocks are mined,
// so it falls behind the wall clock that stamps a proof, and the validator rejects the proof as
// ProofGeneratedInTheFutureIsNotValid. Levelling the clock is not enough, because the next proof is
// stamped later still: the node has to run ahead, by enough to cover the rest of the run. How far
// that is comes from the validator itself, below.
async function putNodeClockAhead(validator: Contract) {
  // How far ahead to go, measured here rather than fixed: half of the shortest window the deployed
  // validator allows between a timestamp it is given and the current block. Being ahead is what
  // makes a proof valid, and being too far ahead is what makes one expire, so half splits the two.
  const windows = await Promise.all([
    validator.getProofExpirationTimeout(),
    validator.getRevocationStateExpirationTimeout(),
    validator.getGISTRootExpirationTimeout(),
  ]);
  const shortest = Math.min(...windows.map(Number));
  const margin = Math.floor(shortest / 2);

  const nodeClock = async () => Number((await ethers.provider.getBlock("latest"))!.timestamp);
  const aheadBy = async () => (await nodeClock()) - Math.floor(Date.now() / 1000);

  const before = await aheadBy();
  if (before < margin) {
    await ethers.provider.send("evm_increaseTime", [margin - before]);
    await ethers.provider.send("evm_mine", []);
  }

  // Read it back. evm_increaseTime does not always leave a lasting offset, and a clock that is
  // still behind fails much later as ProofGeneratedInTheFutureIsNotValid, which says nothing.
  const after = await aheadBy();
  if (after < 0) {
    throw new Error(
      `The node clock is ${-after}s behind real time and evm_increaseTime did not move it far ` +
        `enough. A proof is stamped with real time, so the validator would reject it as generated ` +
        `in the future. Restart the node, or move its clock forward by hand.`,
    );
  }
  console.log(
    `Node clock is ${after}s ahead of real time, within the validator's shortest ` +
      `window of ${shortest}s.`,
  );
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

  if (isLocal(rpcUrl)) {
    await putNodeClockAhead(validator);
  }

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
