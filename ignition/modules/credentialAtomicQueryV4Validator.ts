import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import {
  CIRCUIT_ID_V4,
  contractsInfo,
  TRANSPARENT_UPGRADEABLE_PROXY_ABI,
  TRANSPARENT_UPGRADEABLE_PROXY_BYTECODE,
} from "../../helpers/constants";
import {
  Groth16VerifierCredentialAtomicQueryV4OnChainModule,
  Groth16VerifierCredentialAtomicQueryV4OnChain_16_16_64_16_32Module,
} from "./groth16verifiers";
import {
  Create2AddressAnchorAtModule,
  CredentialAtomicQueryV4ValidatorAtModule,
  CredentialAtomicQueryV4ValidatorNewImplementationAtModule,
  Groth16VerifierCredentialAtomicQueryV4OnChain_16_16_64_16_32WrapperAtModule,
  Groth16VerifierCredentialAtomicQueryV4OnChainWrapperAtModule,
  StateBlsAtModule,
} from "./contractsAt";

const CredentialAtomicQueryV4ValidatorProxyFirstImplementationModule = buildModule(
  "CredentialAtomicQueryV4ValidatorProxyFirstImplementationModule",
  (m) => {
    const proxyAdminOwner = m.getParameter("proxyAdminOwner");

    // This contract is supposed to be deployed to the same address across many networks,
    // so the first implementation address is a dummy contract that does nothing but accepts any calldata.
    // Therefore, it is a mechanism to deploy TransparentUpgradeableProxy contract
    // with constant constructor arguments, so predictable init bytecode and predictable CREATE2 address.
    // Subsequent upgrades are supposed to switch this proxy to the real implementation.

    const create2AddressAnchor = m.useModule(Create2AddressAnchorAtModule).contract;
    const proxy = m.contract(
      "TransparentUpgradeableProxy",
      {
        abi: TRANSPARENT_UPGRADEABLE_PROXY_ABI,
        contractName: "TransparentUpgradeableProxy",
        bytecode: TRANSPARENT_UPGRADEABLE_PROXY_BYTECODE,
        sourceName: "",
        linkReferences: {},
      },
      [create2AddressAnchor, proxyAdminOwner, contractsInfo.VALIDATOR_V4.create2Calldata],
    );

    const proxyAdminAddress = m.readEventArgument(proxy, "AdminChanged", "newAdmin");
    const proxyAdmin = m.contractAt("ProxyAdmin", proxyAdminAddress);
    return { proxyAdmin, proxy };
  },
);

const CredentialAtomicQueryV4ValidatorFinalImplementationModule = buildModule(
  "CredentialAtomicQueryV4ValidatorFinalImplementationModule",
  (m) => {
    const state = m.useModule(StateBlsAtModule).proxy;
    const { groth16VerifierV4 } = m.useModule(Groth16VerifierCredentialAtomicQueryV4OnChainModule);
    const { groth16VerifierV4_16_16_64_16_32 } = m.useModule(
      Groth16VerifierCredentialAtomicQueryV4OnChain_16_16_64_16_32Module,
    );
    const newImplementation = m.contract(contractsInfo.VALIDATOR_V4.name);
    return {
      groth16VerifierV4,
      groth16VerifierV4_16_16_64_16_32,
      state,
      newImplementation,
    };
  },
);

export const CredentialAtomicQueryV4ValidatorProxyModule = buildModule(
  "CredentialAtomicQueryV4ValidatorProxyModule",
  (m) => {
    const { proxy, proxyAdmin } = m.useModule(
      CredentialAtomicQueryV4ValidatorProxyFirstImplementationModule,
    );
    const { groth16VerifierV4, groth16VerifierV4_16_16_64_16_32, state, newImplementation } =
      m.useModule(CredentialAtomicQueryV4ValidatorFinalImplementationModule);
    return {
      groth16VerifierV4,
      groth16VerifierV4_16_16_64_16_32,
      state,
      newImplementation,
      proxyAdmin,
      proxy,
    };
  },
);

const CredentialAtomicQueryV4ValidatorProxyFinalImplementationModule = buildModule(
  "CredentialAtomicQueryV4ValidatorProxyFinalImplementationModule",
  (m) => {
    const proxyAdminOwner = m.getAccount(0);
    const { proxy, proxyAdmin } = m.useModule(CredentialAtomicQueryV4ValidatorAtModule);
    const state = m.useModule(StateBlsAtModule).proxy;
    const { contract: groth16VerifierV4 } = m.useModule(
      Groth16VerifierCredentialAtomicQueryV4OnChainWrapperAtModule,
    );
    const { contract: groth16VerifierV4_16_16_64_16_32 } = m.useModule(
      Groth16VerifierCredentialAtomicQueryV4OnChain_16_16_64_16_32WrapperAtModule,
    );
    const { contract: newImplementation } = m.useModule(
      CredentialAtomicQueryV4ValidatorNewImplementationAtModule,
    );

    const initializeData = m.encodeFunctionCall(newImplementation, "initialize", [
      state,
      [groth16VerifierV4, groth16VerifierV4_16_16_64_16_32],
      [CIRCUIT_ID_V4.AtomicQueryV4OnChain, CIRCUIT_ID_V4.AtomicQueryV4OnChain_16_16_64_16_32],
      proxyAdminOwner,
    ]);

    m.call(proxyAdmin, "upgradeAndCall", [proxy, newImplementation, initializeData], {
      from: proxyAdminOwner,
    });

    return {
      groth16VerifierV4,
      groth16VerifierV4_16_16_64_16_32,
      state,
      newImplementation,
      proxyAdmin,
      proxy,
    };
  },
);

const CredentialAtomicQueryV4ValidatorModule = buildModule(
  "CredentialAtomicQueryV4ValidatorModule",
  (m) => {
    const {
      groth16VerifierV4,
      groth16VerifierV4_16_16_64_16_32,
      state,
      newImplementation,
      proxyAdmin,
      proxy,
    } = m.useModule(CredentialAtomicQueryV4ValidatorProxyFinalImplementationModule);

    const credentialAtomicQueryV4Validator = m.contractAt(contractsInfo.VALIDATOR_V4.name, proxy);

    return {
      credentialAtomicQueryV4Validator,
      groth16VerifierV4,
      groth16VerifierV4_16_16_64_16_32,
      state,
      newImplementation,
      proxyAdmin,
      proxy,
    };
  },
);

export default CredentialAtomicQueryV4ValidatorModule;
