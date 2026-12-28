import { Contract, JsonRpcProvider } from "ethers";
import {
  calculateQueryHashV2,
  calculateQueryHashV3,
} from "../../../../test/utils/query-hash-utils";
import {
  packV3ValidatorParams,
  packValidatorParams,
} from "../../../../test/utils/validator-pack-utils";
import { Blockchain, BytesHelper, DID, DidMethod, NetworkId } from "@iden3/js-iden3-core";
import {
  initCircuitStorage,
  initInMemoryDataStorageAndWallets,
  initPackageManager,
  initProofService,
} from "./walletSetup";
import {
  BasicMessage,
  BLS12381,
  buildVerifierId,
  byteEncoder,
  calculateCoreSchemaHash,
  calculateQueryHashV3 as calculateQueryHashV3OnCurve,
  CircuitId,
  ContractInvokeRequest,
  ContractInvokeRequestBody,
  ContractInvokeResponse,
  ContractInvokeTransactionData,
  ContractMessageHandlerOptions,
  ContractRequestHandler,
  core,
  CredentialRequest,
  CredentialStatusType,
  defaultEthConnectionConfig,
  hexToBytes,
  IPackageManager,
  OnChainZKPVerifier,
  Operators,
  ProofService,
  ProofType,
  PROTOCOL_CONSTANTS,
  ZeroKnowledgeProofRequest,
} from "@0xpolygonid/js-sdk";
import { getChainId } from "../../../../helpers/helperUtils";
import { calculateRequestID } from "../../../../test/utils/id-calculation-utils";
import * as uuid from "uuid";
import { CIRCUIT_ID_V4, contractsInfo, Groth16VerifierType } from "../../../../helpers/constants";
import { network } from "hardhat";

const { ethers, networkName } = await network.connect();

const rhsUrl = "https://rhs-staging.polygonid.me";
let nullifierSessionId = 11837235;

// A merklized root is a BN254 Poseidon hash, which the BLS12-381 circuits cannot open. V4 therefore
// uses a credential that keeps its fields in the claim slots.
const KYC_V4_SCHEMA =
  "https://raw.githubusercontent.com/iden3/claim-schema-vocab/main/schemas/json/kyc-nonmerklized.json";
const KYC_V4_CONTEXT =
  "https://raw.githubusercontent.com/iden3/claim-schema-vocab/main/schemas/json-ld/kyc-nonmerklized.jsonld";

// One V4 validator, two circuits. The SDK uses the -16-16-64-16-32 one unless a merkle tree is too
// deep for it, and a request accepts only the circuit it names.
const V4_REQUESTS = {
  v4: {
    circuitId: CIRCUIT_ID_V4.AtomicQueryV4OnChain,
    nullifierSessionId: nullifierSessionId + 2,
  },
  v4_16_16_64_16_32: {
    circuitId: CIRCUIT_ID_V4.AtomicQueryV4OnChain_16_16_64_16_32,
    nullifierSessionId: nullifierSessionId + 3,
  },
} as const;

type VerifierType = "mtpV2" | "sigV2" | "v3" | "v3stable" | keyof typeof V4_REQUESTS;

function getV4Request(verifierType: Groth16VerifierType) {
  return verifierType === "v4" || verifierType === "v4_16_16_64_16_32"
    ? V4_REQUESTS[verifierType]
    : undefined;
}

// StateBls accepts its own id type, and the SDK reads a DID's state on the chain that the DID's
// network names. So take the network from the id type and point it at this chain.
async function useStateDidNetwork(stateContractAddress: string, chainId: number) {
  const state = await ethers.getContractAt(contractsInfo.STATE_BLS.name, stateContractAddress);
  const [methodByte, networkFlag] = ethers.getBytes(await state.getDefaultIdType());
  const method = core.findDIDMethodByValue(methodByte);
  const blockchain = core.findBlockchainForDIDMethodByValue(method, networkFlag);
  const networkId = core.findNetworkIDForDIDMethodByValue(method, networkFlag);
  core.registerDidMethodNetwork({ method, blockchain, network: networkId, chainId, networkFlag });
  return { method, blockchain, networkId };
}

function createKYCAgeCredential(
  did: core.DID,
  birthday: number,
  credentialSchema = "https://raw.githubusercontent.com/iden3/claim-schema-vocab/main/schemas/json/KYCAgeCredential-v3.json",
) {
  const credentialRequest: CredentialRequest = {
    credentialSchema,
    type: "KYCAgeCredential",
    credentialSubject: {
      id: did.string(),
      birthday: birthday,
      documentType: 99,
    },
    expiration: 12345678888,
    revocationOpts: {
      type: CredentialStatusType.Iden3ReverseSparseMerkleTreeProof,
      id: rhsUrl,
    },
  };
  return credentialRequest;
}

function createKYCAgeCredentialRequest(
  requestId: bigint,
  circuitId: CircuitId,
  credentialRequest: CredentialRequest,
  v4NullifierSessionId?: number,
): ZeroKnowledgeProofRequest {
  switch (circuitId) {
    case CircuitId.AtomicQueryV4OnChain: {
      const proofReq: ZeroKnowledgeProofRequest = {
        id: requestId.toString(),
        circuitId: CircuitId.AtomicQueryV4OnChain,
        params: {
          nullifierSessionId: v4NullifierSessionId,
        },
        query: {
          groupId: 0,
          allowedIssuers: ["*"],
          type: credentialRequest.type,
          context: KYC_V4_CONTEXT,
          credentialSubject: {
            birthday: {
              $ne: 20020101,
            },
          },
        },
      };
      return proofReq;
    }
    case CircuitId.AtomicQueryV3OnChain: {
      const proofReq: ZeroKnowledgeProofRequest = {
        id: requestId.toString(),
        circuitId: CircuitId.AtomicQueryV3OnChain,
        params: {
          nullifierSessionId: nullifierSessionId,
        },
        query: {
          groupId: 0,
          allowedIssuers: ["*"],
          proofType: ProofType.BJJSignature,
          type: credentialRequest.type,
          context:
            "https://raw.githubusercontent.com/iden3/claim-schema-vocab/main/schemas/json-ld/kyc-v3.json-ld",
          credentialSubject: {
            birthday: {
              $ne: 20020101,
            },
          },
        },
      };
      return proofReq;
    }
    case CircuitId.AtomicQueryV3OnChainStable: {
      const proofReq: ZeroKnowledgeProofRequest = {
        id: requestId.toString(),
        circuitId: CircuitId.AtomicQueryV3OnChainStable,
        params: {
          nullifierSessionId: nullifierSessionId + 1, // to have a different nullifierSessionId than v3 non stable
        },
        query: {
          groupId: 0,
          allowedIssuers: ["*"],
          proofType: ProofType.BJJSignature,
          type: credentialRequest.type,
          context:
            "https://raw.githubusercontent.com/iden3/claim-schema-vocab/main/schemas/json-ld/kyc-v3.json-ld",
          credentialSubject: {
            birthday: {
              $ne: 20020101,
            },
          },
        },
      };
      return proofReq;
    }
    default: {
      const proofReq: ZeroKnowledgeProofRequest = {
        id: requestId.toString(),
        circuitId,
        optional: false,
        query: {
          allowedIssuers: ["*"],
          type: credentialRequest.type,
          context:
            "https://raw.githubusercontent.com/iden3/claim-schema-vocab/main/schemas/json-ld/kyc-v3.json-ld",
          credentialSubject: {
            birthday: {
              $ne: 20020101,
            },
          },
        },
      };

      return proofReq;
    }
  }
}

function getParamsFromChainId(chainId: number) {
  let rpcUrl: string;
  let method: string;
  let blockchain: string;
  let networkId: string;

  switch (chainId) {
    case 31337:
      rpcUrl = "http://localhost:8545";
      method = DidMethod.Iden3;
      blockchain = Blockchain.Polygon;
      networkId = NetworkId.Amoy;
      break;
    case 80002:
      rpcUrl = process.env.POLYGON_AMOY_RPC_URL as string;
      method = DidMethod.Iden3;
      blockchain = Blockchain.Polygon;
      networkId = NetworkId.Amoy;
      break;
    case 137:
      rpcUrl = process.env.POLYGON_MAINNET_RPC_URL as string;
      method = DidMethod.Iden3;
      blockchain = Blockchain.Polygon;
      networkId = NetworkId.Main;
      break;
    case 1:
      rpcUrl = process.env.ETHEREUM_MAINNET_RPC_URL as string;
      method = DidMethod.Iden3;
      blockchain = Blockchain.Ethereum;
      networkId = NetworkId.Main;
      break;
    case 11155111:
      rpcUrl = process.env.ETHEREUM_SEPOLIA_RPC_URL as string;
      method = DidMethod.Iden3;
      blockchain = Blockchain.Ethereum;
      networkId = NetworkId.Sepolia;
      break;
    case 2442:
      rpcUrl = process.env.ZKEVM_CARDONA_RPC_URL as string;
      method = DidMethod.Iden3;
      blockchain = Blockchain.Polygon;
      networkId = NetworkId.Cardona;
      break;
    case 1101:
      rpcUrl = process.env.ZKEVM_MAINNET_RPC_URL as string;
      method = DidMethod.Iden3;
      blockchain = Blockchain.Polygon;
      networkId = NetworkId.Zkevm;
      break;
    case 59141:
      rpcUrl = process.env.LINEA_SEPOLIA_RPC_URL as string;
      method = DidMethod.Iden3;
      blockchain = Blockchain.Linea;
      networkId = NetworkId.Sepolia;
      break;
    case 59144:
      rpcUrl = process.env.LINEA_MAINNET_RPC_URL as string;
      method = DidMethod.Iden3;
      blockchain = Blockchain.Linea;
      networkId = NetworkId.Main;
      break;
    case 21000:
      rpcUrl = process.env.PRIVADO_MAINNET_RPC_URL as string;
      method = DidMethod.Iden3;
      blockchain = Blockchain.Privado;
      networkId = NetworkId.Main;
      break;
    case 21001:
      rpcUrl = process.env.PRIVADO_TESTNET_RPC_URL as string;
      method = DidMethod.Iden3;
      blockchain = Blockchain.Privado;
      networkId = NetworkId.Test;
      break;
    case 45056:
      rpcUrl = process.env.BILLIONS_MAINNET_RPC_URL as string;
      method = DidMethod.Iden3;
      blockchain = Blockchain.Billions;
      networkId = NetworkId.Main;
      break;
    case 6913:
      rpcUrl = process.env.BILLIONS_TESTNET_RPC_URL as string;
      method = DidMethod.Iden3;
      blockchain = Blockchain.Billions;
      networkId = NetworkId.Test;
      break;
    case 84532:
      rpcUrl = process.env.BASE_SEPOLIA_RPC_URL as string;
      method = DidMethod.Iden3;
      blockchain = "base";
      networkId = "test";
      break;
    case 8453:
      rpcUrl = process.env.BASE_MAINNET_RPC_URL as string;
      method = DidMethod.Iden3;
      blockchain = "base";
      networkId = "main";
      break;
    case 97:
      rpcUrl = process.env.BNB_TESTNET_RPC_URL as string;
      method = DidMethod.Iden3;
      blockchain = "bnb";
      networkId = "test";
      break;
    case 56:
      rpcUrl = process.env.BNB_MAINNET_RPC_URL as string;
      method = DidMethod.Iden3;
      blockchain = "bnb";
      networkId = "main";
      break;
    default:
      throw new Error(`Unsupported chainId: ${chainId}`);
  }

  return { rpcUrl, method, blockchain, networkId };
}

export async function submitZKPResponses_KYCAgeCredential(
  requestId: bigint,
  verifier: Contract,
  verifierType: VerifierType,
  opts: any,
) {
  console.log(`================= ${verifierType} KYCAgeCredential ===================`);
  let chainId: number;
  if (opts.provider) {
    chainId = Number((await opts.provider.getNetwork()).chainId);
  } else {
    chainId = (await getChainId()) || 80002;
  }

  if (!opts.stateContractAddress) {
    throw new Error("stateContractAddress is not set");
  }

  const v4 = getV4Request(verifierType);
  const chainParams = getParamsFromChainId(chainId);
  // opts.rpcUrl points the run at a node other than the default one for the chain
  const rpcUrl: string = opts.rpcUrl ?? chainParams.rpcUrl;
  const { method, blockchain, networkId } = v4
    ? await useStateDidNetwork(opts.stateContractAddress, chainId)
    : chainParams;

  console.log(
    `Chain ID: ${chainId}, RPC URL: ${rpcUrl}, Method: ${method}, Network ID: ${networkId}`,
  );
  let signer: any;

  if (opts.signer) {
    signer = opts.signer;
  } else {
    signer = new ethers.Wallet(process.env.PRIVATE_KEY as string, new JsonRpcProvider(rpcUrl)); //signerHre;
  }

  console.log("Signer: ", await signer.address);

  const walletConfigs = [
    {
      rpcUrl: rpcUrl,
      contractAddress: opts.stateContractAddress,
      chainId: chainId,
    },
  ];
  const issuerWallets = await initInMemoryDataStorageAndWallets(walletConfigs, {
    localRevocation: !!v4,
  });
  // V4 proves non-revocation from the merkle trees of both parties, so one wallet holds them.
  const userWallets = v4 ? issuerWallets : await initInMemoryDataStorageAndWallets(walletConfigs);

  const {
    dataStorage: issuerDataStorage,
    credentialWallet: issuerCredentialWallet,
    identityWallet: issuerIdentityWallet,
  } = issuerWallets;

  const {
    dataStorage: userDataStorage,
    credentialWallet: userCredentialWallet,
    identityWallet: userIdentityWallet,
  } = userWallets;

  const circuitStorage = await initCircuitStorage();
  const userProofService = await initProofService(
    userIdentityWallet,
    userCredentialWallet,
    userDataStorage.states,
    circuitStorage,
  );

  const packageMgr = await initPackageManager(
    [
      await circuitStorage.loadCircuitData(CircuitId.AuthV2),
      await circuitStorage.loadCircuitData(CircuitId.AuthV3),
      await circuitStorage.loadCircuitData(CircuitId.AuthV3_8_32),
    ],
    [
      {
        circuitId: CircuitId.AuthV2,
        prepareFunc: userProofService.generateAuthInputs.bind(userProofService),
      },
      {
        circuitId: CircuitId.AuthV3,
        prepareFunc: userProofService.generateAuthInputs.bind(userProofService),
      },
      {
        circuitId: CircuitId.AuthV3_8_32,
        prepareFunc: userProofService.generateAuthInputs.bind(userProofService),
      },
    ],
    userProofService.verifyState.bind(userProofService),
  );

  const issuerProofService = await initProofService(
    issuerIdentityWallet,
    issuerCredentialWallet,
    issuerDataStorage.states,
    circuitStorage,
  );

  const identityOptions = {
    method: method,
    blockchain: blockchain,
    networkId: networkId,
    curve: v4 ? BLS12381 : undefined,
    revocationOpts: {
      type: CredentialStatusType.Iden3ReverseSparseMerkleTreeProof,
      id: rhsUrl,
      // the RHS hashes on BN254, so it cannot take a BLS12-381 tree
      genesisPublishingDisabled: !!v4,
    },
  };

  console.log("=============== user did ===============");
  // createIdentity writes a random seed into its options, so each call gets a copy
  const { did: userDID } = await userIdentityWallet.createIdentity({ ...identityOptions });

  console.log(userDID.string());

  console.log("=============== issuer did ===============");
  const { did: issuerDID } = await issuerIdentityWallet.createIdentity({ ...identityOptions });
  console.log(issuerDID.string());

  console.log("=============== issue kyc credential ===============");
  // credential is issued on the profile!
  const profileDID = await userIdentityWallet.createProfile(userDID, 50, issuerDID.string());
  const credentialRequest = createKYCAgeCredential(
    profileDID,
    19960424,
    v4 ? KYC_V4_SCHEMA : undefined,
  );
  const credential = await issuerIdentityWallet.issueCredential(issuerDID, credentialRequest);

  await issuerDataStorage.credential.saveCredential(credential);
  await userDataStorage.credential.saveCredential(credential);

  console.log(`================= generate ${verifierType} proof ===================`);

  // Verifier Id in the verifier network
  const verifierId = buildVerifierId(await verifier.getAddress(), {
    blockchain: Blockchain.Privado,
    networkId: NetworkId.Main,
    method: DidMethod.Iden3,
  });
  const verifierDID = DID.parseFromId(verifierId);
  let proofReq: ZeroKnowledgeProofRequest;

  switch (verifierType) {
    case "mtpV2":
      const res = await issuerIdentityWallet.addCredentialsToMerkleTree([credential], issuerDID);
      console.log("================= push states to rhs ===================");

      await issuerIdentityWallet.publishRevocationInfoByCredentialStatusType(
        issuerDID,
        CredentialStatusType.Iden3ReverseSparseMerkleTreeProof,
        { rhsUrl },
      );

      console.log("================= publish to blockchain ================");

      const txId = await issuerProofService.transitState(
        issuerDID,
        res.oldTreeState,
        true,
        issuerDataStorage.states,
        signer,
      );
      console.log(txId);

      console.log("================= generate credentialAtomicMTPV2 ===================");
      const credsWithIden3MTPProof = await issuerIdentityWallet.generateIden3SparseMerkleTreeProof(
        issuerDID,
        res.credentials,
        txId,
      );

      // console.log(credsWithIden3MTPProof);
      await issuerCredentialWallet.saveAll(credsWithIden3MTPProof);
      // We need to save the credential to the user wallet
      await userCredentialWallet.saveAll(credsWithIden3MTPProof);

      proofReq = createKYCAgeCredentialRequest(
        requestId,
        CircuitId.AtomicQueryMTPV2OnChain,
        credentialRequest,
      );
      break;
    case "sigV2":
      proofReq = createKYCAgeCredentialRequest(
        requestId,
        CircuitId.AtomicQuerySigV2OnChain,
        credentialRequest,
      );
      break;
    case "v3":
      proofReq = createKYCAgeCredentialRequest(
        requestId,
        CircuitId.AtomicQueryV3OnChain,
        credentialRequest,
      );
      break;
    case "v3stable":
      proofReq = createKYCAgeCredentialRequest(
        requestId,
        CircuitId.AtomicQueryV3OnChainStable,
        credentialRequest,
      );
      break;
    case "v4":
    case "v4_16_16_64_16_32":
      if (verifierType === "v4") {
        // Only a tree deeper than 15 levels gets the base circuit. Two revoked nonces that share
        // 20 low bits with the credential's make its non-revocation proof deeper than that.
        console.log("=============== deepen the issuer revocation tree ===============");
        const { claimsTree, revocationTree, rootsTree, state } =
          await issuerIdentityWallet.getDIDTreeModel(issuerDID);
        const genesisTreeState = {
          state,
          claimsRoot: await claimsTree.root(),
          revocationRoot: await revocationTree.root(),
          rootOfRoots: await rootsTree.root(),
        };
        const nonce = BigInt((credential.credentialStatus as any).revocationNonce);
        for (const bit of [20n, 21n]) {
          await revocationTree.add(nonce + (1n << bit), 0n);
        }
        console.log("================= publish to blockchain ================");
        console.log(
          await issuerProofService.transitState(
            issuerDID,
            genesisTreeState,
            true,
            issuerDataStorage.states,
            signer,
          ),
        );
      }
      proofReq = createKYCAgeCredentialRequest(
        requestId,
        CircuitId.AtomicQueryV4OnChain,
        credentialRequest,
        v4!.nullifierSessionId,
      );
      break;
  }

  const ciResponse = await submitResponse(
    [proofReq],
    verifierDID,
    profileDID,
    signer.address,
    packageMgr,
    userProofService,
    {
      verifierContractAddress: await verifier.getAddress(),
      resolverUrl: "https://resolver.privado.id",
      verifierChainId: chainId,
      verifierRpcUrl: rpcUrl,
      ethSigner: signer,
      authMethod: opts.authMethod || "authV2",
      // V4 uses embedded auth: the request validator checks the sender itself
      accept: v4 ? ["iden3comm/v1;env=application/iden3comm-plain-json"] : undefined,
    },
  );

  // In forks in local increment time for avoiding "Proof generated in the future is not valid"
  /*if (networkName === "hardhat" || networkName === "localhost") {
    console.log("Increase time for 55 minutes in local network...");
    await hre.network.provider.send("evm_increaseTime", [3300]);
  }*/

  if (
    (ciResponse as ContractInvokeResponse).body.scope.length === 1 &&
    (ciResponse as ContractInvokeResponse).body.scope[0].id === requestId.toString()
  ) {
    console.log(`================= submitResponse Proof OK!!!! ===================`);
  } else {
    console.log(`================= submitResponse Proof KO!!!! ===================`);
  }

  return {
    txHash: (ciResponse as ContractInvokeResponse).body.transaction_data.txHash!,
    userId: DID.idFromDID(profileDID).bigInt(),
    issuerId: DID.idFromDID(issuerDID).bigInt(),
  };
}

export async function submitResponse(
  requests: ZeroKnowledgeProofRequest[],
  verifierDID: DID,
  profileDID: DID,
  userAddress: string,
  packageMgr: IPackageManager,
  proofService: ProofService,
  opts: any,
): Promise<BasicMessage | null> {
  const methodId = "06c86a91";
  const conf = defaultEthConnectionConfig;
  conf.contractAddress = opts.verifierContractAddress;
  conf.url = opts.verifierRpcUrl;
  conf.chainId = Number(opts.verifierChainId || 31337); // verifier chain id

  const zkpVerifier = new OnChainZKPVerifier([conf], { didResolverUrl: opts.resolverUrl });
  const contractRequestHandler = new ContractRequestHandler(packageMgr, proofService, zkpVerifier);

  const transactionData: ContractInvokeTransactionData = {
    contract_address: opts.verifierContractAddress,
    method_id: methodId,
    chain_id: conf.chainId,
  };

  const challenge = BytesHelper.bytesToInt(hexToBytes(userAddress));

  const options: ContractMessageHandlerOptions = {
    senderDid: profileDID,
    ethSigner: opts.ethSigner,
    challenge,
  };

  const ciRequestBody: ContractInvokeRequestBody = {
    reason: "reason",
    transaction_data: transactionData,
    scope: requests,
    accept: opts.accept ?? [
      "iden3comm/v1;env=application/iden3-zkp-json;circuitId=authV3-8-32;alg=groth16",
    ],
  };

  const id = uuid.v4();
  const ciRequest: ContractInvokeRequest = {
    id: id,
    typ: PROTOCOL_CONSTANTS.MediaType.PlainMessage,
    type: PROTOCOL_CONSTANTS.PROTOCOL_MESSAGE_TYPE.CONTRACT_INVOKE_REQUEST_MESSAGE_TYPE,
    thid: id,
    body: ciRequestBody,
    from: verifierDID.string(),
    to: profileDID.string(),
  };

  const ciResponse = await contractRequestHandler.handle(ciRequest, options);

  return ciResponse;
}

export async function setZKPRequest_KYCAgeCredential(
  verifier: Contract,
  validatorAddress: string,
  groth16VerifierType: Groth16VerifierType,
  provider?: JsonRpcProvider,
  signer?: any,
): Promise<bigint> {
  console.log(
    `================= setRequest ${groth16VerifierType} KYCAgeCredential ===================`,
  );
  let chainId: number;
  let network: string;

  if (!signer) {
    const [signerHre] = await ethers.getSigners();
    signer = signerHre;
  }
  console.log("Signer: ", signer.address);

  if (provider) {
    chainId = Number((await provider.getNetwork()).chainId);
    network = (await provider.getNetwork()).name;
  } else {
    chainId = (await getChainId()) || 80002;
    network = networkName;
  }

  const methodId = "06c86a91";

  const verifierId = buildVerifierId(await verifier.getAddress(), {
    blockchain: Blockchain.Privado,
    networkId: NetworkId.Main,
    method: DidMethod.Iden3,
  });

  // you can run https://go.dev/play/p/oB_oOW7kBEw to get schema hash and claimPathKey using YOUR schema
  const schemaBigInt = "74977327600848231385663280181476307657";

  // merklized path to field in the W3C credential according to JSONLD  schema e.g. birthday in the KYCAgeCredential under the url "https://raw.githubusercontent.com/iden3/claim-schema-vocab/main/schemas/json-ld/kyc-v3.json-ld"
  const schemaClaimPathKey =
    "20376033832371109177683048456014525905119173674985843915445634726167450989630";

  let circuitId: string;
  switch (groth16VerifierType) {
    case "mtpV2":
      circuitId = CircuitId.AtomicQueryMTPV2OnChain;
      break;
    case "sigV2":
      circuitId = CircuitId.AtomicQuerySigV2OnChain;
      break;
    case "v3":
      circuitId = CircuitId.AtomicQueryV3OnChain;
      break;
    case "v3stable":
      circuitId = CircuitId.AtomicQueryV3OnChainStable;
      break;
    case "v4":
    case "v4_16_16_64_16_32":
      circuitId = V4_REQUESTS[groth16VerifierType].circuitId;
      break;
    case "authV2":
      circuitId = CircuitId.AuthV2;
      break;
    default:
      throw new Error(`Unsupported groth16VerifierType: ${groth16VerifierType}`);
  }

  let dataKYCAgeCredential: string;

  let queryKYCAgeCredential: any = {
    schema: schemaBigInt,
    claimPathKey: schemaClaimPathKey,
    operator: Operators.NE,
    slotIndex: 0,
    queryHash: "",
    value: [20020101, ...new Array(63).fill(0)], // for operators 1-3 only first value matters
    circuitIds: [circuitId],
    skipClaimRevocationCheck: false,
    claimPathNotExists: 0,
  };

  const v4 = getV4Request(groth16VerifierType);

  if (groth16VerifierType === "v3" || groth16VerifierType === "v3stable" || v4) {
    queryKYCAgeCredential = {
      ...queryKYCAgeCredential,
      allowedIssuers: [],
      verifierID: verifierId.bigInt(),
      nullifierSessionID:
        v4?.nullifierSessionId ?? nullifierSessionId + (groth16VerifierType === "v3stable" ? 1 : 0),
      groupID: 0,
      proofType: 0,
    };

    if (v4) {
      // birthday is in slot 2 (iden3_serialization slotIndexA), so there is no claim path
      queryKYCAgeCredential.slotIndex = 2;
      queryKYCAgeCredential.claimPathKey = "0";
      const schemaHash = calculateCoreSchemaHash(
        byteEncoder.encode(`${KYC_V4_CONTEXT}#KYCAgeCredential`),
      );
      queryKYCAgeCredential.schema = schemaHash.bigInt().toString();
      queryKYCAgeCredential.queryHash = calculateQueryHashV3OnCurve(
        queryKYCAgeCredential.value.map((i) => BigInt(i)),
        schemaHash,
        queryKYCAgeCredential.slotIndex,
        queryKYCAgeCredential.operator,
        queryKYCAgeCredential.claimPathKey,
        1, // value array size
        0, // merklized
        queryKYCAgeCredential.skipClaimRevocationCheck ? 0 : 1,
        queryKYCAgeCredential.verifierID.toString(),
        queryKYCAgeCredential.nullifierSessionID,
        BLS12381,
      ).toString();
    } else {
      queryKYCAgeCredential.queryHash = calculateQueryHashV3(
        queryKYCAgeCredential.value.map((i) => BigInt(i)),
        queryKYCAgeCredential.schema,
        queryKYCAgeCredential.slotIndex,
        queryKYCAgeCredential.operator,
        queryKYCAgeCredential.claimPathKey,
        1, //queryKYCAgeCredential.value.length, // for operator LT it should be 1 for value
        1, // merklized
        queryKYCAgeCredential.skipClaimRevocationCheck ? 0 : 1,
        queryKYCAgeCredential.verifierID.toString(),
        queryKYCAgeCredential.nullifierSessionID,
      ).toString();
    }

    dataKYCAgeCredential = packV3ValidatorParams(queryKYCAgeCredential);
  } else {
    queryKYCAgeCredential.queryHash = calculateQueryHashV2(
      queryKYCAgeCredential.value.map((i) => BigInt(i)),
      queryKYCAgeCredential.schema,
      queryKYCAgeCredential.slotIndex,
      queryKYCAgeCredential.operator,
      queryKYCAgeCredential.claimPathKey,
      queryKYCAgeCredential.claimPathNotExists,
    ).toString();

    dataKYCAgeCredential = packValidatorParams(queryKYCAgeCredential);
  }

  const requestId = calculateRequestID(dataKYCAgeCredential, await signer.getAddress());

  console.log(`Request ID to create: ${requestId}`);
  const requestIdExists = await verifier.requestIdExists(requestId);
  if (!requestIdExists) {
    const invokeRequestMetadataKYCAgeCredential = {
      id: "7f38a193-0918-4a48-9fac-36adfdb8b543",
      typ: "application/iden3comm-plain-json",
      type: "https://iden3-communication.io/proofs/1.0/contract-invoke-request",
      thid: "7f38a193-0918-4a48-9fac-36adfdb8b543",
      from: DID.parseFromId(verifierId).string(),
      body: {
        reason: "for testing submitResponse",
        transaction_data: {
          contract_address: await verifier.getAddress(),
          method_id: methodId,
          chain_id: chainId,
          network: network,
        },
        scope: [
          {
            id: requestId.toString(),
            // a wallet asks the SDK for the circuit family; the SDK picks the circuit
            circuitId: v4 ? CircuitId.AtomicQueryV4OnChain : queryKYCAgeCredential.circuitIds[0],
            query: {
              allowedIssuers:
                !queryKYCAgeCredential.allowedIssuers ||
                !queryKYCAgeCredential.allowedIssuers.length
                  ? ["*"]
                  : queryKYCAgeCredential.allowedIssuers,
              context: v4
                ? KYC_V4_CONTEXT
                : "https://raw.githubusercontent.com/iden3/claim-schema-vocab/main/schemas/json-ld/kyc-v3.json-ld",
              credentialSubject: {
                birthday: {
                  $ne: 20020101,
                },
              },
              type: "KYCAgeCredential",
            },
          },
        ],
      },
    };

    const tx = await verifier.setRequests(
      [
        {
          requestId: requestId.toString(),
          metadata: JSON.stringify(invokeRequestMetadataKYCAgeCredential),
          validator: validatorAddress,
          creator: await signer.getAddress(),
          params: dataKYCAgeCredential,
        },
      ],
      /*{
        gasPrice: 50000000000,
        initialBaseFeePerGas: 25000000000,
        gasLimit: 10000000,
      },*/
    );

    console.log(`Request ID: ${requestId} is set in tx ${tx.hash}`);
    await tx.wait();
  } else {
    console.log(`Request ID: ${requestId} already exists`);
  }
  return requestId; // Return the requestId for further use
}
