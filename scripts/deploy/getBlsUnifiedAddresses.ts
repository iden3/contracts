import { network } from "hardhat";
import { contractsInfo, ORACLE_SIGNING_ADDRESS_HARDHAT } from "../../helpers/constants";
import Create2AddressAnchorModule from "../../ignition/modules/create2AddressAnchor";
import {
  Groth16VerifierAuthV4_8_32Module,
  Groth16VerifierAuthV4Module,
  Groth16VerifierCredentialAtomicQueryV4OnChain_16_16_64_16_32Module,
  Groth16VerifierCredentialAtomicQueryV4OnChainModule,
} from "../../ignition/modules/groth16verifiers";
import {
  Poseidon1Module,
  Poseidon2Module,
  Poseidon3Module,
  Poseidon4Module,
  PoseidonBls1Module,
  PoseidonBls2Module,
  PoseidonBls3Module,
  PoseidonBls4Module,
  SmtLibBlsModule,
} from "../../ignition/modules/libraries";
import { StateBlsProxyModule } from "../../ignition/modules/state";

// Computes the CREATE2 unified addresses of the libraries and Groth16 verifiers of the BLS12-381
// stack, and compares them with helpers/constants.ts. These contracts are not proxies, so
// test/get-own-unified-addresses.test.ts does not cover them.
//
// Run: npx hardhat run scripts/deploy/getBlsUnifiedAddresses.ts
//
// It always deploys to a fresh in-process chain, whatever --network says.
//
// The addresses of compiled contracts (SmtLibBls and the verifiers) hold only for the build they
// were computed with: compiler version, optimizer settings and EVM target all change them. That is
// why the BN254 SmtLib, deployed from an earlier build, is not one of the controls.
const { ignition } = await network.connect("default");

// Addresses that were determined before this script existed. If it cannot reproduce them, the
// method is wrong and none of the other addresses it prints can be trusted.
const CONTROLS = [
  "CREATE2_ADDRESS_ANCHOR",
  "POSEIDON_1",
  "POSEIDON_2",
  "POSEIDON_3",
  "POSEIDON_4",
  "SMT_LIB_BLS",
  "STATE_BLS",
];

async function deploy(module: any, parameters: any = {}): Promise<any> {
  return ignition.deploy(module, { strategy: "create2", parameters });
}

async function computeAddresses() {
  const addresses: Record<string, string> = {};

  const { create2AddressAnchor } = await deploy(Create2AddressAnchorModule);
  addresses.CREATE2_ADDRESS_ANCHOR = create2AddressAnchor.target;

  const poseidons = {
    POSEIDON_1: Poseidon1Module,
    POSEIDON_2: Poseidon2Module,
    POSEIDON_3: Poseidon3Module,
    POSEIDON_4: Poseidon4Module,
    POSEIDON_BLS_1: PoseidonBls1Module,
    POSEIDON_BLS_2: PoseidonBls2Module,
    POSEIDON_BLS_3: PoseidonBls3Module,
    POSEIDON_BLS_4: PoseidonBls4Module,
  };
  for (const [key, module] of Object.entries(poseidons)) {
    addresses[key] = (await deploy(module)).poseidon.target;
  }

  const smtLibBls = await deploy(SmtLibBlsModule, {
    PoseidonBls2AtModule: { contractAddress: addresses.POSEIDON_BLS_2 },
    PoseidonBls3AtModule: { contractAddress: addresses.POSEIDON_BLS_3 },
  });
  addresses.SMT_LIB_BLS = smtLibBls.smtLib.target;

  // The proxy address depends on the anchor, the proxy admin owner and the create2Calldata.
  const stateBls = await deploy(StateBlsProxyModule, {
    Create2AddressAnchorAtModule: { contractAddress: addresses.CREATE2_ADDRESS_ANCHOR },
    StateBlsProxyFirstImplementationModule: {
      proxyAdminOwner: contractsInfo.STATE_BLS.verificationOpts.constructorArgsProxyAdmin[0],
    },
    CrossChainProofValidatorBlsModule: { oracleSigningAddress: ORACLE_SIGNING_ADDRESS_HARDHAT },
    PoseidonBls1AtModule: { contractAddress: addresses.POSEIDON_BLS_1 },
    SmtLibBlsAtModule: { contractAddress: addresses.SMT_LIB_BLS },
  });
  addresses.STATE_BLS = stateBls.proxy.target;
  addresses.GROTH16_VERIFIER_STATE_TRANSITION_V4 = stateBls.groth16Verifier.target;

  addresses.GROTH16_VERIFIER_V4 = (
    await deploy(Groth16VerifierCredentialAtomicQueryV4OnChainModule)
  ).groth16VerifierV4.target;
  addresses.GROTH16_VERIFIER_V4_16_16_64_16_32 = (
    await deploy(Groth16VerifierCredentialAtomicQueryV4OnChain_16_16_64_16_32Module)
  ).groth16VerifierV4_16_16_64_16_32.target;
  addresses.GROTH16_VERIFIER_AUTH_V4 = (
    await deploy(Groth16VerifierAuthV4Module)
  ).groth16VerifierAuthV4.target;
  addresses.GROTH16_VERIFIER_AUTH_V4_8_32 = (
    await deploy(Groth16VerifierAuthV4_8_32Module)
  ).groth16VerifierAuthV4_8_32.target;

  return addresses;
}

async function main() {
  const addresses = await computeAddresses();
  const recorded = (key: string): string =>
    contractsInfo[key as keyof typeof contractsInfo].unifiedAddress;

  const failedControls = CONTROLS.filter((key) => addresses[key] !== recorded(key));
  if (failedControls.length > 0) {
    throw new Error(
      `Controls not reproduced, do not record any address from this run:\n` +
        failedControls
          .map((key) => `  ${key}: computed ${addresses[key]}, recorded ${recorded(key)}`)
          .join("\n"),
    );
  }

  let mismatches = 0;
  for (const [key, address] of Object.entries(addresses)) {
    let status = CONTROLS.includes(key) ? "control reproduced" : "matches";
    if (recorded(key) === "") {
      status = "NOT RECORDED";
    } else if (recorded(key) !== address) {
      status = `MISMATCH, recorded ${recorded(key)}`;
      mismatches++;
    }
    console.log(`${key.padEnd(38)} ${address}  ${status}`);
  }
  if (mismatches > 0) {
    throw new Error(`${mismatches} recorded address(es) do not match`);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
