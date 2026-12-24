import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import {
  CIRCUIT_ID_V4,
  contractsInfo,
  TRANSPARENT_UPGRADEABLE_PROXY_ABI,
  TRANSPARENT_UPGRADEABLE_PROXY_BYTECODE,
} from "../../../helpers/constants";
import {
  Groth16VerifierCredentialAtomicQueryV4OnChainModule,
  Groth16VerifierCredentialAtomicQueryV4OnChain_16_16_64_16_32Module,
} from "./groth16verifiers";
import { StateBlsModule } from "./state";

export const CredentialAtomicQueryV4ValidatorImplementationModule = buildModule(
  "CredentialAtomicQueryV4ValidatorImplementationModule",
  (m) => {
    const implementation = m.contract(contractsInfo.VALIDATOR_V4.name);
    return {
      implementation,
    };
  },
);

const CredentialAtomicQueryV4ValidatorProxyModule = buildModule(
  "CredentialAtomicQueryV4ValidatorProxyModule",
  (m) => {
    const { implementation } = m.useModule(CredentialAtomicQueryV4ValidatorImplementationModule);
    const { groth16VerifierV4 } = m.useModule(Groth16VerifierCredentialAtomicQueryV4OnChainModule);
    const { groth16VerifierV4_16_16_64_16_32 } = m.useModule(
      Groth16VerifierCredentialAtomicQueryV4OnChain_16_16_64_16_32Module,
    );
    const state = m.useModule(StateBlsModule).state;

    const proxyAdminOwner = m.getAccount(0);
    const contractOwner = m.getAccount(0);

    const initializeData = m.encodeFunctionCall(implementation, "initialize", [
      state,
      [groth16VerifierV4, groth16VerifierV4_16_16_64_16_32],
      [CIRCUIT_ID_V4.AtomicQueryV4OnChain, CIRCUIT_ID_V4.AtomicQueryV4OnChain_16_16_64_16_32],
      contractOwner,
    ]);

    const proxy = m.contract(
      "TransparentUpgradeableProxy",
      {
        abi: TRANSPARENT_UPGRADEABLE_PROXY_ABI,
        contractName: "TransparentUpgradeableProxy",
        bytecode: TRANSPARENT_UPGRADEABLE_PROXY_BYTECODE,
        sourceName: "",
        linkReferences: {},
      },
      [implementation, proxyAdminOwner, initializeData],
    );

    return { proxy, state };
  },
);

const CredentialAtomicQueryV4ValidatorModule = buildModule(
  "CredentialAtomicQueryV4ValidatorModule",
  (m) => {
    const { proxy, state } = m.useModule(CredentialAtomicQueryV4ValidatorProxyModule);
    const credentialAtomicQueryV4Validator = m.contractAt(contractsInfo.VALIDATOR_V4.name, proxy);
    return { credentialAtomicQueryV4Validator, state };
  },
);

export default CredentialAtomicQueryV4ValidatorModule;
