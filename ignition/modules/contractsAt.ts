import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import { contractsInfo } from "../../helpers/constants";
import { mapCurves } from "./curves";

function buildContractAtModule(moduleId: string, contractName: string) {
  return buildModule(moduleId, (m) => {
    const contractAddress = m.getParameter("contractAddress");
    const contract = m.contractAt(contractName, contractAddress);
    return { contract };
  });
}

function buildProxyAtModule(moduleId: string, contractName: string) {
  return buildModule(moduleId, (m) => {
    const proxyAddress = m.getParameter("proxyAddress");
    const proxyAdminAddress = m.getParameter("proxyAdminAddress");
    const proxy = m.contractAt(contractName, proxyAddress);
    const proxyAdmin = m.contractAt("ProxyAdmin", proxyAdminAddress);
    return { proxy, proxyAdmin };
  });
}

export const Create2AddressAnchorAtModule = buildModule("Create2AddressAnchorAtModule", (m) => {
  const contractAddress = m.getParameter("contractAddress");
  const contract = m.contractAt(contractsInfo.CREATE2_ADDRESS_ANCHOR.name, contractAddress);

  return { contract };
});

export const VerifierLibAtModule = buildModule("VerifierLibAtModule", (m) => {
  const contractAddress = m.getParameter("contractAddress");
  const contract = m.contractAt(contractsInfo.VERIFIER_LIB.name, contractAddress);
  return { contract };
});

export const StateLibAtModule = buildModule("StateLibAtModule", (m) => {
  const contractAddress = m.getParameter("contractAddress");
  const contract = m.contractAt(contractsInfo.STATE_LIB.name, contractAddress);
  return { contract };
});

export const contractsAtModules = mapCurves(({ infix, stateProxy, stateTransitionVerifier }) => ({
  poseidon1: buildContractAtModule(`Poseidon${infix}1AtModule`, contractsInfo.POSEIDON_1.name),
  poseidon2: buildContractAtModule(`Poseidon${infix}2AtModule`, contractsInfo.POSEIDON_2.name),
  poseidon3: buildContractAtModule(`Poseidon${infix}3AtModule`, contractsInfo.POSEIDON_3.name),
  poseidon4: buildContractAtModule(`Poseidon${infix}4AtModule`, contractsInfo.POSEIDON_4.name),
  smtLib: buildContractAtModule(`SmtLib${infix}AtModule`, contractsInfo.SMT_LIB.name),
  stateTransitionVerifier: buildContractAtModule(
    `${stateTransitionVerifier.name}AtModule`,
    stateTransitionVerifier.name,
  ),
  stateNewImplementation: buildContractAtModule(
    `State${infix}NewImplementationAtModule`,
    stateProxy.name,
  ),
  state: buildProxyAtModule(`State${infix}AtModule`, stateProxy.name),
  crossChainProofValidator: buildContractAtModule(
    `CrossChainProofValidator${infix}AtModule`,
    contractsInfo.CROSS_CHAIN_PROOF_VALIDATOR.name,
  ),
}));

export const {
  poseidon1: Poseidon1AtModule,
  poseidon2: Poseidon2AtModule,
  poseidon3: Poseidon3AtModule,
  poseidon4: Poseidon4AtModule,
  smtLib: SmtLibAtModule,
  stateTransitionVerifier: Groth16VerifierStateTransitionAtModule,
  stateNewImplementation: StateNewImplementationAtModule,
  state: StateAtModule,
  crossChainProofValidator: CrossChainProofValidatorAtModule,
} = contractsAtModules.bn128;

export const {
  poseidon1: PoseidonBls1AtModule,
  poseidon2: PoseidonBls2AtModule,
  poseidon3: PoseidonBls3AtModule,
  poseidon4: PoseidonBls4AtModule,
  smtLib: SmtLibBlsAtModule,
  stateTransitionVerifier: Groth16VerifierStateTransitionV4AtModule,
  stateNewImplementation: StateBlsNewImplementationAtModule,
  state: StateBlsAtModule,
  crossChainProofValidator: CrossChainProofValidatorBlsAtModule,
} = contractsAtModules.bls12381;

export const UniversalVerifierNewImplementationAtModule = buildModule(
  "UniversalVerifierNewImplementationAtModule",
  (m) => {
    const contractAddress = m.getParameter("contractAddress");
    const contract = m.contractAt(contractsInfo.UNIVERSAL_VERIFIER.name, contractAddress);
    return { contract };
  },
);

export const UniversalVerifierAtModule = buildModule("UniversalVerifierAtModule", (m) => {
  const proxyAddress = m.getParameter("proxyAddress");
  const proxyAdminAddress = m.getParameter("proxyAdminAddress");
  const proxy = m.contractAt(contractsInfo.UNIVERSAL_VERIFIER.name, proxyAddress);
  const proxyAdmin = m.contractAt("ProxyAdmin", proxyAdminAddress);
  return { proxy, proxyAdmin };
});

export const UniversalVerifierV4NewImplementationAtModule = buildModule(
  "UniversalVerifierV4NewImplementationAtModule",
  (m) => {
    const contractAddress = m.getParameter("contractAddress");
    const contract = m.contractAt(contractsInfo.UNIVERSAL_VERIFIER_V4.name, contractAddress);
    return { contract };
  },
);

export const UniversalVerifierV4AtModule = buildModule("UniversalVerifierV4AtModule", (m) => {
  const proxyAddress = m.getParameter("proxyAddress");
  const proxyAdminAddress = m.getParameter("proxyAdminAddress");
  const proxy = m.contractAt(contractsInfo.UNIVERSAL_VERIFIER_V4.name, proxyAddress);
  const proxyAdmin = m.contractAt("ProxyAdmin", proxyAdminAddress);
  return { proxy, proxyAdmin };
});

export const IdentityTreeStoreNewImplementationAtModule = buildModule(
  "IdentityTreeStoreNewImplementationAtModule",
  (m) => {
    const contractAddress = m.getParameter("contractAddress");
    const contract = m.contractAt(contractsInfo.IDENTITY_TREE_STORE.name, contractAddress);
    return { contract };
  },
);

export const IdentityTreeStoreAtModule = buildModule("IdentityTreeStoreAtModule", (m) => {
  const proxyAddress = m.getParameter("proxyAddress");
  const proxyAdminAddress = m.getParameter("proxyAdminAddress");
  const proxy = m.contractAt(contractsInfo.IDENTITY_TREE_STORE.name, proxyAddress);
  const proxyAdmin = m.contractAt("ProxyAdmin", proxyAdminAddress);
  return { proxy, proxyAdmin };
});

export const Groth16VerifierMTPWrapperAtModule = buildModule(
  "Groth16VerifierMTPWrapperAtModule",
  (m) => {
    const contractAddress = m.getParameter("contractAddress");
    const contract = m.contractAt(contractsInfo.GROTH16_VERIFIER_MTP.name, contractAddress);
    return { contract };
  },
);

export const CredentialAtomicQueryMTPV2ValidatorNewImplementationAtModule = buildModule(
  "CredentialAtomicQueryMTPV2ValidatorNewImplementationAtModule",
  (m) => {
    const contractAddress = m.getParameter("contractAddress");
    const contract = m.contractAt(contractsInfo.VALIDATOR_MTP.name, contractAddress);
    return { contract };
  },
);

export const CredentialAtomicQueryMTPV2ValidatorAtModule = buildModule(
  "CredentialAtomicQueryMTPV2ValidatorAtModule",
  (m) => {
    const proxyAddress = m.getParameter("proxyAddress");
    const proxyAdminAddress = m.getParameter("proxyAdminAddress");
    const proxy = m.contractAt(contractsInfo.VALIDATOR_MTP.name, proxyAddress);
    const proxyAdmin = m.contractAt("ProxyAdmin", proxyAdminAddress);
    return { proxy, proxyAdmin };
  },
);

export const Groth16VerifierSigWrapperAtModule = buildModule(
  "Groth16VerifierSigWrapperAtModule",
  (m) => {
    const contractAddress = m.getParameter("contractAddress");
    const contract = m.contractAt(contractsInfo.GROTH16_VERIFIER_SIG.name, contractAddress);
    return { contract };
  },
);

export const CredentialAtomicQuerySigV2ValidatorNewImplementationAtModule = buildModule(
  "CredentialAtomicQuerySigV2ValidatorNewImplementationAtModule",
  (m) => {
    const contractAddress = m.getParameter("contractAddress");
    const contract = m.contractAt(contractsInfo.VALIDATOR_SIG.name, contractAddress);
    return { contract };
  },
);

export const CredentialAtomicQuerySigV2ValidatorAtModule = buildModule(
  "CredentialAtomicQuerySigV2ValidatorAtModule",
  (m) => {
    const proxyAddress = m.getParameter("proxyAddress");
    const proxyAdminAddress = m.getParameter("proxyAdminAddress");
    const proxy = m.contractAt(contractsInfo.VALIDATOR_SIG.name, proxyAddress);
    const proxyAdmin = m.contractAt("ProxyAdmin", proxyAdminAddress);
    return { proxy, proxyAdmin };
  },
);

export const Groth16VerifierV3WrapperAtModule = buildModule(
  "Groth16VerifierV3WrapperAtModule",
  (m) => {
    const contractAddress = m.getParameter("contractAddress");
    const contract = m.contractAt(contractsInfo.GROTH16_VERIFIER_V3.name, contractAddress);
    return { contract };
  },
);

export const CredentialAtomicQueryV3ValidatorNewImplementationAtModule = buildModule(
  "CredentialAtomicQueryV3ValidatorNewImplementationAtModule",
  (m) => {
    const contractAddress = m.getParameter("contractAddress");
    const contract = m.contractAt(contractsInfo.VALIDATOR_V3.name, contractAddress);
    return { contract };
  },
);

export const CredentialAtomicQueryV3ValidatorAtModule = buildModule(
  "CredentialAtomicQueryV3ValidatorAtModule",
  (m) => {
    const proxyAddress = m.getParameter("proxyAddress");
    const proxyAdminAddress = m.getParameter("proxyAdminAddress");
    const proxy = m.contractAt(contractsInfo.VALIDATOR_V3.name, proxyAddress);
    const proxyAdmin = m.contractAt("ProxyAdmin", proxyAdminAddress);
    return { proxy, proxyAdmin };
  },
);

export const Groth16VerifierV3StableWrapperAtModule = buildModule(
  "Groth16VerifierV3StableWrapperAtModule",
  (m) => {
    const contractAddress = m.getParameter("contractAddress");
    const contract = m.contractAt(contractsInfo.GROTH16_VERIFIER_V3_STABLE.name, contractAddress);
    return { contract };
  },
);

export const CredentialAtomicQueryV3StableValidatorNewImplementationAtModule = buildModule(
  "CredentialAtomicQueryV3StableValidatorNewImplementationAtModule",
  (m) => {
    const contractAddress = m.getParameter("contractAddress");
    const contract = m.contractAt(contractsInfo.VALIDATOR_V3_STABLE.name, contractAddress);
    return { contract };
  },
);

export const CredentialAtomicQueryV3StableValidatorAtModule = buildModule(
  "CredentialAtomicQueryV3StableValidatorAtModule",
  (m) => {
    const proxyAddress = m.getParameter("proxyAddress");
    const proxyAdminAddress = m.getParameter("proxyAdminAddress");
    const proxy = m.contractAt(contractsInfo.VALIDATOR_V3_STABLE.name, proxyAddress);
    const proxyAdmin = m.contractAt("ProxyAdmin", proxyAdminAddress);
    return { proxy, proxyAdmin };
  },
);

export const Groth16VerifierV3Stable_16_16_64_16_32WrapperAtModule = buildModule(
  "Groth16VerifierV3Stable_16_16_64_16_32WrapperAtModule",
  (m) => {
    const contractAddress = m.getParameter("contractAddress");
    const contract = m.contractAt(
      contractsInfo.GROTH16_VERIFIER_V3_STABLE_16_16_64_16_32.name,
      contractAddress,
    );
    return { contract };
  },
);

export const Groth16VerifierCredentialAtomicQueryV4OnChainWrapperAtModule = buildModule(
  "Groth16VerifierCredentialAtomicQueryV4OnChainWrapperAtModule",
  (m) => {
    const contractAddress = m.getParameter("contractAddress");
    const contract = m.contractAt(contractsInfo.GROTH16_VERIFIER_V4.name, contractAddress);
    return { contract };
  },
);

export const Groth16VerifierCredentialAtomicQueryV4OnChain_16_16_64_16_32WrapperAtModule =
  buildModule(
    "Groth16VerifierCredentialAtomicQueryV4OnChain_16_16_64_16_32WrapperAtModule",
    (m) => {
      const contractAddress = m.getParameter("contractAddress");
      const contract = m.contractAt(
        contractsInfo.GROTH16_VERIFIER_V4_16_16_64_16_32.name,
        contractAddress,
      );
      return { contract };
    },
  );

export const CredentialAtomicQueryV4ValidatorNewImplementationAtModule = buildModule(
  "CredentialAtomicQueryV4ValidatorNewImplementationAtModule",
  (m) => {
    const contractAddress = m.getParameter("contractAddress");
    const contract = m.contractAt(contractsInfo.VALIDATOR_V4.name, contractAddress);
    return { contract };
  },
);

export const CredentialAtomicQueryV4ValidatorAtModule = buildModule(
  "CredentialAtomicQueryV4ValidatorAtModule",
  (m) => {
    const proxyAddress = m.getParameter("proxyAddress");
    const proxyAdminAddress = m.getParameter("proxyAdminAddress");
    const proxy = m.contractAt(contractsInfo.VALIDATOR_V4.name, proxyAddress);
    const proxyAdmin = m.contractAt("ProxyAdmin", proxyAdminAddress);
    return { proxy, proxyAdmin };
  },
);

export const Groth16VerifierLinkedMultiQuery10WrapperAtModule = buildModule(
  "Groth16VerifierLinkedMultiQuery10WrapperAtModule",
  (m) => {
    const contractAddress = m.getParameter("contractAddress");
    const contract = m.contractAt(
      contractsInfo.GROTH16_VERIFIER_LINKED_MULTI_QUERY_10.name,
      contractAddress,
    );
    return { contract };
  },
);

export const LinkedMultiQueryValidatorNewImplementationAtModule = buildModule(
  "LinkedMultiQueryValidatorNewImplementationAtModule",
  (m) => {
    const contractAddress = m.getParameter("contractAddress");
    const contract = m.contractAt(contractsInfo.VALIDATOR_LINKED_MULTI_QUERY.name, contractAddress);
    return { contract };
  },
);

export const LinkedMultiQueryValidatorAtModule = buildModule(
  "LinkedMultiQueryValidatorAtModule",
  (m) => {
    const proxyAddress = m.getParameter("proxyAddress");
    const proxyAdminAddress = m.getParameter("proxyAdminAddress");
    const proxy = m.contractAt(contractsInfo.VALIDATOR_LINKED_MULTI_QUERY.name, proxyAddress);
    const proxyAdmin = m.contractAt("ProxyAdmin", proxyAdminAddress);
    return { proxy, proxyAdmin };
  },
);

export const Groth16VerifierLinkedMultiQueryWrapperAtModule = buildModule(
  "Groth16VerifierLinkedMultiQueryWrapperAtModule",
  (m) => {
    const contractAddress = m.getParameter("contractAddress");
    const contract = m.contractAt(
      contractsInfo.GROTH16_VERIFIER_LINKED_MULTI_QUERY.name,
      contractAddress,
    );
    return { contract };
  },
);

export const LinkedMultiQueryStableValidatorNewImplementationAtModule = buildModule(
  "LinkedMultiQueryStableValidatorNewImplementationAtModule",
  (m) => {
    const contractAddress = m.getParameter("contractAddress");
    const contract = m.contractAt(
      contractsInfo.VALIDATOR_LINKED_MULTI_QUERY_STABLE.name,
      contractAddress,
    );
    return { contract };
  },
);

export const LinkedMultiQueryStableValidatorAtModule = buildModule(
  "LinkedMultiQueryStableValidatorAtModule",
  (m) => {
    const proxyAddress = m.getParameter("proxyAddress");
    const proxyAdminAddress = m.getParameter("proxyAdminAddress");
    const proxy = m.contractAt(
      contractsInfo.VALIDATOR_LINKED_MULTI_QUERY_STABLE.name,
      proxyAddress,
    );
    const proxyAdmin = m.contractAt("ProxyAdmin", proxyAdminAddress);
    return { proxy, proxyAdmin };
  },
);

export const Groth16VerifierLinkedMultiQuery5WrapperAtModule = buildModule(
  "Groth16VerifierLinkedMultiQuery5WrapperAtModule",
  (m) => {
    const contractAddress = m.getParameter("contractAddress");
    const contract = m.contractAt(
      contractsInfo.GROTH16_VERIFIER_LINKED_MULTI_QUERY_5.name,
      contractAddress,
    );
    return { contract };
  },
);

export const Groth16VerifierLinkedMultiQuery3WrapperAtModule = buildModule(
  "Groth16VerifierLinkedMultiQuery3WrapperAtModule",
  (m) => {
    const contractAddress = m.getParameter("contractAddress");
    const contract = m.contractAt(
      contractsInfo.GROTH16_VERIFIER_LINKED_MULTI_QUERY_3.name,
      contractAddress,
    );
    return { contract };
  },
);

export const Groth16VerifierAuthV2WrapperAtModule = buildModule(
  "Groth16VerifierAuthV2WrapperAtModule",
  (m) => {
    const contractAddress = m.getParameter("contractAddress");
    const contract = m.contractAt(contractsInfo.GROTH16_VERIFIER_AUTH_V2.name, contractAddress);
    return { contract };
  },
);

export const Groth16VerifierAuthV3WrapperAtModule = buildModule(
  "Groth16VerifierAuthV3WrapperAtModule",
  (m) => {
    const contractAddress = m.getParameter("contractAddress");
    const contract = m.contractAt(contractsInfo.GROTH16_VERIFIER_AUTH_V3.name, contractAddress);
    return { contract };
  },
);

export const Groth16VerifierAuthV3_8_32WrapperAtModule = buildModule(
  "Groth16VerifierAuthV3_8_32WrapperAtModule",
  (m) => {
    const contractAddress = m.getParameter("contractAddress");
    const contract = m.contractAt(
      contractsInfo.GROTH16_VERIFIER_AUTH_V3_8_32.name,
      contractAddress,
    );
    return { contract };
  },
);

export const Groth16VerifierAuthV4WrapperAtModule = buildModule(
  "Groth16VerifierAuthV4WrapperAtModule",
  (m) => {
    const contractAddress = m.getParameter("contractAddress");
    const contract = m.contractAt(contractsInfo.GROTH16_VERIFIER_AUTH_V4.name, contractAddress);
    return { contract };
  },
);

export const Groth16VerifierAuthV4_8_32WrapperAtModule = buildModule(
  "Groth16VerifierAuthV4_8_32WrapperAtModule",
  (m) => {
    const contractAddress = m.getParameter("contractAddress");
    const contract = m.contractAt(
      contractsInfo.GROTH16_VERIFIER_AUTH_V4_8_32.name,
      contractAddress,
    );
    return { contract };
  },
);

export const AuthV2ValidatorNewImplementationAtModule = buildModule(
  "AuthV2ValidatorNewImplementationAtModule",
  (m) => {
    const contractAddress = m.getParameter("contractAddress");
    const contract = m.contractAt(contractsInfo.VALIDATOR_AUTH_V2.name, contractAddress);
    return { contract };
  },
);

export const AuthV2ValidatorAtModule = buildModule("AuthV2ValidatorAtModule", (m) => {
  const proxyAddress = m.getParameter("proxyAddress");
  const proxyAdminAddress = m.getParameter("proxyAdminAddress");
  const proxy = m.contractAt(contractsInfo.VALIDATOR_AUTH_V2.name, proxyAddress);
  const proxyAdmin = m.contractAt("ProxyAdmin", proxyAdminAddress);
  return { proxy, proxyAdmin };
});

export const AuthV3ValidatorNewImplementationAtModule = buildModule(
  "AuthV3ValidatorNewImplementationAtModule",
  (m) => {
    const contractAddress = m.getParameter("contractAddress");
    const contract = m.contractAt(contractsInfo.VALIDATOR_AUTH_V3.name, contractAddress);
    return { contract };
  },
);

export const AuthV3ValidatorAtModule = buildModule("AuthV3ValidatorAtModule", (m) => {
  const proxyAddress = m.getParameter("proxyAddress");
  const proxyAdminAddress = m.getParameter("proxyAdminAddress");
  const proxy = m.contractAt(contractsInfo.VALIDATOR_AUTH_V3.name, proxyAddress);
  const proxyAdmin = m.contractAt("ProxyAdmin", proxyAdminAddress);
  return { proxy, proxyAdmin };
});

export const AuthV3_8_32ValidatorNewImplementationAtModule = buildModule(
  "AuthV3_8_32ValidatorNewImplementationAtModule",
  (m) => {
    const contractAddress = m.getParameter("contractAddress");
    const contract = m.contractAt(contractsInfo.VALIDATOR_AUTH_V3_8_32.name, contractAddress);
    return { contract };
  },
);

export const AuthV3_8_32ValidatorAtModule = buildModule("AuthV3_8_32ValidatorAtModule", (m) => {
  const proxyAddress = m.getParameter("proxyAddress");
  const proxyAdminAddress = m.getParameter("proxyAdminAddress");
  const proxy = m.contractAt(contractsInfo.VALIDATOR_AUTH_V3_8_32.name, proxyAddress);
  const proxyAdmin = m.contractAt("ProxyAdmin", proxyAdminAddress);
  return { proxy, proxyAdmin };
});

export const AuthV4ValidatorNewImplementationAtModule = buildModule(
  "AuthV4ValidatorNewImplementationAtModule",
  (m) => {
    const contractAddress = m.getParameter("contractAddress");
    const contract = m.contractAt(contractsInfo.VALIDATOR_AUTH_V4.name, contractAddress);
    return { contract };
  },
);

export const AuthV4ValidatorAtModule = buildModule("AuthV4ValidatorAtModule", (m) => {
  const proxyAddress = m.getParameter("proxyAddress");
  const proxyAdminAddress = m.getParameter("proxyAdminAddress");
  const proxy = m.contractAt(contractsInfo.VALIDATOR_AUTH_V4.name, proxyAddress);
  const proxyAdmin = m.contractAt("ProxyAdmin", proxyAdminAddress);
  return { proxy, proxyAdmin };
});

export const AuthV4_8_32ValidatorNewImplementationAtModule = buildModule(
  "AuthV4_8_32ValidatorNewImplementationAtModule",
  (m) => {
    const contractAddress = m.getParameter("contractAddress");
    const contract = m.contractAt(contractsInfo.VALIDATOR_AUTH_V4_8_32.name, contractAddress);
    return { contract };
  },
);

export const AuthV4_8_32ValidatorAtModule = buildModule("AuthV4_8_32ValidatorAtModule", (m) => {
  const proxyAddress = m.getParameter("proxyAddress");
  const proxyAdminAddress = m.getParameter("proxyAdminAddress");
  const proxy = m.contractAt(contractsInfo.VALIDATOR_AUTH_V4_8_32.name, proxyAddress);
  const proxyAdmin = m.contractAt("ProxyAdmin", proxyAdminAddress);
  return { proxy, proxyAdmin };
});

export const EthIdentityValidatorNewImplementationAtModule = buildModule(
  "EthIdentityValidatorNewImplementationAtModule",
  (m) => {
    const contractAddress = m.getParameter("contractAddress");
    const contract = m.contractAt(contractsInfo.VALIDATOR_ETH_IDENTITY.name, contractAddress);
    return { contract };
  },
);

export const EthIdentityValidatorAtModule = buildModule("EthIdentityValidatorAtModule", (m) => {
  const proxyAddress = m.getParameter("proxyAddress");
  const proxyAdminAddress = m.getParameter("proxyAdminAddress");
  const proxy = m.contractAt(contractsInfo.VALIDATOR_ETH_IDENTITY.name, proxyAddress);
  const proxyAdmin = m.contractAt("ProxyAdmin", proxyAdminAddress);
  return { proxy, proxyAdmin };
});

export const MCPaymentNewImplementationAtModule = buildModule(
  "MCPaymentNewImplementationAtModule",
  (m) => {
    const contractAddress = m.getParameter("contractAddress");
    const contract = m.contractAt(contractsInfo.MC_PAYMENT.name, contractAddress);
    return { contract };
  },
);

export const MCPaymentAtModule = buildModule("MCPaymentAtModule", (m) => {
  const proxyAddress = m.getParameter("proxyAddress");
  const proxyAdminAddress = m.getParameter("proxyAdminAddress");
  const proxy = m.contractAt(contractsInfo.MC_PAYMENT.name, proxyAddress);
  const proxyAdmin = m.contractAt("ProxyAdmin", proxyAdminAddress);
  return { proxy, proxyAdmin };
});

export const VCPaymentNewImplementationAtModule = buildModule(
  "VCPaymentNewImplementationAtModule",
  (m) => {
    const contractAddress = m.getParameter("contractAddress");
    const contract = m.contractAt(contractsInfo.VC_PAYMENT.name, contractAddress);
    return { contract };
  },
);

export const VCPaymentAtModule = buildModule("VCPaymentAtModule", (m) => {
  const proxyAddress = m.getParameter("proxyAddress");
  const proxyAdminAddress = m.getParameter("proxyAdminAddress");
  const proxy = m.contractAt(contractsInfo.VC_PAYMENT.name, proxyAddress);
  const proxyAdmin = m.contractAt("ProxyAdmin", proxyAdminAddress);
  return { proxy, proxyAdmin };
});
