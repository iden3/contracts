import { network } from "hardhat";
import { contractsInfo } from "../../helpers/constants";
import Create2AddressAnchorModule from "../../ignition/modules/create2AddressAnchor";
import { GeneralProxyModule } from "../../test/utils/unified-contracts-utils";

// Computes the CREATE2 unified address of the UniversalVerifierV4 proxy and compares it with
// helpers/constants.ts. The address depends on the anchor, the proxy admin owner and the
// create2Calldata, not on the implementation.
//
// Run: npx hardhat run scripts/deploy/getUniversalVerifierV4UnifiedAddress.ts
//
// It always deploys to a fresh in-process chain, whatever --network says.
const { ignition } = await network.connect("default");

const TARGET = "UNIVERSAL_VERIFIER_V4";

// Proxy addresses that were determined before this script existed. If it cannot reproduce them, the
// method is wrong and the address it prints for the target cannot be trusted.
const CONTROLS = ["UNIVERSAL_VERIFIER", "STATE_BLS"] as const;

async function main() {
  const { create2AddressAnchor } = await ignition.deploy(Create2AddressAnchorModule, {
    strategy: "create2",
  });
  if (create2AddressAnchor.target !== contractsInfo.CREATE2_ADDRESS_ANCHOR.unifiedAddress) {
    throw new Error(`Anchor not at its unified address: ${create2AddressAnchor.target}`);
  }

  async function proxyAddress(key: typeof TARGET | (typeof CONTROLS)[number]): Promise<string> {
    const { create2Calldata, verificationOpts } = contractsInfo[key];
    const { proxy } = await ignition.deploy(GeneralProxyModule, {
      strategy: "create2",
      parameters: {
        GeneralProxyModule: {
          create2Calldata,
          proxyAdminOwner: verificationOpts.constructorArgsProxyAdmin[0],
          create2AddressAnchorAddress: create2AddressAnchor.target as string,
        },
      },
    });
    return proxy.target as string;
  }

  for (const key of CONTROLS) {
    const computed = await proxyAddress(key);
    const recorded = contractsInfo[key].unifiedAddress;
    if (computed !== recorded) {
      throw new Error(`Control ${key} not reproduced: computed ${computed}, recorded ${recorded}`);
    }
    console.log(`${key.padEnd(24)} ${computed}  control reproduced`);
  }

  const computed = await proxyAddress(TARGET);
  const recorded: string = contractsInfo[TARGET].unifiedAddress;
  if (recorded !== "" && recorded !== computed) {
    throw new Error(`${TARGET} mismatch: computed ${computed}, recorded ${recorded}`);
  }
  console.log(`${TARGET.padEnd(24)} ${computed}  ${recorded === "" ? "NOT RECORDED" : "matches"}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
