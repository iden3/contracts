# IDEN3 Smart Contracts [![Test](https://github.com/iden3/contracts/workflows/Tests/badge.svg)](https://github.com/iden3/contracts/actions?query=workflow%3ATests)

All the contracts are deployed using [**CreateX**](https://createx.rocks/) contract factories via [deployCreate2(salt,initCode)](https://github.com/pcaversaccio/createx/blob/main/src/CreateX.sol#L332) function, so reside on the same addresses across all networks deployed.

The contracts were deployed via [TransparentUpgradeableProxy](https://github.com/OpenZeppelin/openzeppelin-contracts/blob/master/contracts/proxy/transparent/TransparentUpgradeableProxy.sol) pattern, so they can be upgraded by our team in the future if needed.

## Smart contracts with unified addresses

|        Smart contract         |                  Address                   |
| :---------------------------: | :----------------------------------------: |
|          **State\***          | 0x3C9acB2205Aa72A05F6D77d708b5Cf85FCa3a896 |
|       **Validator MTP**       | 0xec9EF9c4595B46abF2b6A923BD1529081E03fbBB |
|       **Validator SIG**       | 0x5BD60F3Ef5890260906172EEe1f0a965707791f1 |
|       **Validator V3**        | 0xC616963610A5545EF89b373e1fEAE8A1e505FaFF |
|    **Universal Verifier**     | 0xfcc86A79fCb057A8e55C6B853dff9479C3cf607c |
| **Universal Verifier V2**\*\* | 0x2B0D3f664A5EbbfBD76E6cbc2cA9A504a68d2F4F |
|    **Identity Tree Store**    | 0x7dF78ED37d0B39Ffb6d4D527Bb1865Bf85B60f81 |

\*The only exception are the State contracts for **Polygon Mainnet** and **Polygon Amoy testnet**, which where deployed before the unified address methodology was implemented.

- Polygon Amoy testnet State Contract: **0x1a4cC30f2aA0377b0c3bc9848766D90cb4404124**
- Polygon PoS mainnet State Contract : **0x624ce98D2d27b20b8f8d521723Df8fC4db71D79D**

\*\***Universal Verifier V2** is deployed in the different networks with new interface and possibility for multi request for the same credential in a single transaction. This new interface for setting requests is available in the script [here](https://github.com/iden3/contracts/blob/master/scripts/maintenance/setProofRequest.ts). If you want to set requests for old Universal Verifier you need to do it with the script [here](https://github.com/iden3/contracts/blob/d81b2717e2e4db4aeeee8b9899a5cb6b7ccc3063/scripts/maintenance/setProofRequest.ts)

## Libraries on unified addresses

There are a few libraries, which does not tend to evolve much but can be re-used in many other contracts, e.g. custom onchain-identity. They reside on the same addresses across all networks deployed and serve both project needs and as a public good. Obviously, they are not upgradable.

|      Library       |                  Address                   |
| :----------------: | :----------------------------------------: |
|    **SmtLib\***    | 0x682364078e26C1626abD2B95109D2019E241F0F6 |
| **PoseidonUnit1L** | 0xC72D76D7271924a2AD54a19D216640FeA3d138d9 |
| **PoseidonUnit2L** | 0x72F721D9D5f91353B505207C63B56cF3d9447edB |
| **PoseidonUnit3L** | 0x5Bc89782d5eBF62663Df7Ce5fb4bc7408926A240 |
| **PoseidonUnit4L** | 0x0695cF2c6dfc438a4E40508741888198A6ccacC2 |

## Networks

We have deployed contracts across the following mainnets and testnets so far (**State** contract links below):

**Mainnets**:

- [Ethereum](https://etherscan.io/address/0x3C9acB2205Aa72A05F6D77d708b5Cf85FCa3a896)
- [Polygon POS](https://polygonscan.com/address/0x624ce98d2d27b20b8f8d521723df8fc4db71d79d)
- [Polygon zkEVM](https://zkevm.polygonscan.com/address/0x3C9acB2205Aa72A05F6D77d708b5Cf85FCa3a896)
- [Linea](https://lineascan.build/address/0x3C9acB2205Aa72A05F6D77d708b5Cf85FCa3a896)
- [Base](https://basescan.org/address/0x3C9acB2205Aa72A05F6D77d708b5Cf85FCa3a896)
- [BNB Smart Chain](https://bscscan.com/address/0x3C9acB2205Aa72A05F6D77d708b5Cf85FCa3a896)
- Privado
- [Billions Network](https://explorer.billions.network/address/0x3C9acB2205Aa72A05F6D77d708b5Cf85FCa3a896)

**Testnets**:

- [Ethereum Sepolia](https://sepolia.etherscan.io/address/0x3C9acB2205Aa72A05F6D77d708b5Cf85FCa3a896)
- [Polygon Amoy](https://amoy.polygonscan.com/address/0x1a4cc30f2aa0377b0c3bc9848766d90cb4404124)
- [Polygon zkEVM Cardona](https://cardona-zkevm.polygonscan.com/address/0x3C9acB2205Aa72A05F6D77d708b5Cf85FCa3a896)
- [Linea Sepolia](https://sepolia.lineascan.build/address/0x3C9acB2205Aa72A05F6D77d708b5Cf85FCa3a896)
- [Base Sepolia](https://sepolia.basescan.org/address/0x3C9acB2205Aa72A05F6D77d708b5Cf85FCa3a896)
- [BNB Smart Chain Testnet](https://sepolia.bscscan.com/address/0x3C9acB2205Aa72A05F6D77d708b5Cf85FCa3a896)
- Privado Testnet
- [Billions Testnet](https://explorer-testnet.billions.network/address/0x3C9acB2205Aa72A05F6D77d708b5Cf85FCa3a896)

## Security Audits

1. [Nethermind](https://www.nethermind.io/smart-contract-audits) has performed a security audit of our core smart contracts (State & Smt) and compiled a report on Apr 18, 2023:
   [NM_0069_POLYGON_FINAL.pdf](https://raw.githubusercontent.com/iden3/audits/49031d13ae4a97b16f204770c86296290188c036/contracts/NM0069-FINAL_POLYGON_ID.pdf)

2. [Nethermind](https://www.nethermind.io/smart-contract-audits) has performed a second security audit of our core smart contracts (State, IdentityBase, GenesisUtils, OnChainIdentity) and compiled a report on Sep 13, 2023:
   [NM0113-FINAL-POLYGONID.pdf](https://raw.githubusercontent.com/iden3/audits/49031d13ae4a97b16f204770c86296290188c036/contracts/NM0113-FINAL_POLYGONID.pdf)

3. [Nethermind](https://www.nethermind.io/smart-contract-audits) has performed a third security audit of our core smart contracts (all contracts in cross-chain/\*, payment/\*, verifiers/\* and validators/\* folders) and compiled a report on Apr 4, 2025:
   [NM_0379_Final_PRIVADO_iD.pdf](https://raw.githubusercontent.com/iden3/audits/49031d13ae4a97b16f204770c86296290188c036/contracts/NM_0379_Final_PRIVADO_iD.pdf)

## Deployment methodology with CREATE2 with ignition and ledger

Note, that this methodology is not what expected to be used by the repository users as its purpose is mainly for our team to deploy and maintain the contracts across many networks in a unified way.

The deployment is configured to be done with Ledger device for signing the transactions.
You should configure your Ledger device for `blind signing` in your Ethereum app.
If your device is not detected then review USB connection issues [here](https://support.ledger.com/article/115005165269-zd).

Configure a `.env` file for deployments like this and fill the `LEDGER_ACCOUNT` with your Ledger account address and the desired network rpc urls where you want to deploy.

```
LEDGER_ACCOUNT="<your Ledger deployer address>"

DEPLOY_STRATEGY=create2

PRIVADO_MAINNET_RPC_URL=<rpc url for privado mainnet>
PRIVADO_TESTNET_RPC_URL=<rpc url for privado testnet>
BILLIONS_MAINNET_RPC_URL=<rpc url for billions mainnet>
BILLIONS_TESTNET_RPC_URL=<rpc url for billions testnet>
POLYGON_MAINNET_RPC_URL=<rpc url for polygon mainnet>
POLYGON_AMOY_RPC_URL=<rpc url for polygon amoy>
ETHEREUM_MAINNET_RPC_URL=<rpc url for ethereum mainnet>
ETHEREUM_SEPOLIA_RPC_URL=<rpc url for ethereum sepolia>
ZKEVM_MAINNET_RPC_URL=<rpc url for zkevm mainnet>
ZKEVM_CARDONA_RPC_URL=<rpc url for zkevm cardona>
LINEA_MAINNET_RPC_URL=<rpc url for linea mainnet>
LINEA_SEPOLIA_RPC_URL=<rpc url for linea sepolia>
BASE_MAINNET_RPC_URL=<rpc url for base mainnet>
BASE_SEPOLIA_RPC_URL=<rpc url for base sepolia>
BNB_MAINNET_RPC_URL=<rpc url for bnb mainnet>
BNB_TESTNET_RPC_URL=<rpc url for bnb testnet>

ETHERSCAN_API_KEY=<etherscan api key>
```

There are 2 strategies for the deployment scripts:

- Deployment in 2 steps. First step with unknown address and second step with LEDGER address.
- Deployment in 1 step. 1 step only with LEDGER address.

For this to work with ignition we need to use `parameters` inside the modules to avoid issues with different deployer addresses.
These paramaters will be chain id specific and will be placed in `ignition/modules/params/` for every chain id like `chain-<chainId>.json`

### Deployment in 2 steps

Run the deployment scripts for all the system:

1. Deploy initial implementation contracts for all the system with unknown address
   ```shell
   npx hardhat run scripts/deploy/deployment-step-1/deploySystem.ts --network <your-network>
   ```
2. Deploy final implementation contracts for all the system with LEDGER address
   ```shell
   npx hardhat run scripts/deploy/deployment-step-2/deploySystem.ts --network <your-network>
   ```

### Deploy everything 1 step

1. Deploy create2AnchorAddress that we use for unified addresses
   ```shell
   npx hardhat run scripts/deploy/deployCreate2AddressAnchor.ts --network <your-network>
   ```
2. Deploy libraries contracts
   ```shell
   npx hardhat run scripts/deploy/deployLibraries.ts --network <your-network>
   ```
3. Deploy State contract
   ```shell
   npx hardhat run scripts/deploy/deployState.ts --network <your-network>
   ```
4. Deploy Identity Tree Store contract
   ```
   npx hardhat run scripts/deploy/deployIdentityTreeStore.ts --network <your-network>
   ```
5. Deploy Validators contracts
   ```
   npx hardhat run scripts/deploy/deployValidators.ts --network <your-network>
   ```
6. Deploy Universal Verifier contract
   ```
   npx hardhat run scripts/deploy/deployUniversalVerifier.ts --network <your-network>
   ```
7. Add validators to whitelisted validators in Universal Verifier
   ```
   npx hardhat run scripts/maintenance/addValidatorsToUniversalVerifier.ts --network <your-network>
   ```

### Deploy the BLS12-381 stack

`StateBls` and the V4 validators are a parallel stack to the BN254 one above, not a replacement.
`StateBls` keeps its own GIST built with BLS12-381 Poseidon, and the V4 validators read it.
Deploy them only on chains that have the EIP-2537 precompiles, which the BLS12-381 Groth16
verifiers call. Steps 1 to 3 of the previous section are the prerequisite: the create2 address
anchor must exist, and the BN254 stack is independent of this one.

1. Deploy the BLS12-381 Poseidon libraries and SmtLib
   ```shell
   npx hardhat run scripts/deploy/deployLibrariesBls.ts --network <your-network>
   ```
2. Deploy the StateBls contract
   ```shell
   npx hardhat run scripts/deploy/deployStateBls.ts --network <your-network>
   ```
3. Deploy the V4 validators contracts
   ```shell
   npx hardhat run scripts/deploy/deployValidatorsBls.ts --network <your-network>
   ```

Run them in that order. Each one writes the addresses it deploys back into
`ignition/modules/params/chain-<chainId>.json`, and the next one reads them. There are
`deploy:libraries:bls:<network>`, `deploy:state:bls:<network>` and
`deploy:validators:bls:<network>` npm scripts for the supported networks.

Three things to check before deploying to a real network:

- The `proxyAdminOwner` values in the chain params file must be the account you sign with, or the
  final implementation modules revert with `OwnableUnauthorizedAccount`.
- The oracle must sign cross-chain proofs for `StateBls` under its own EIP-712 domain,
  `StateInfoBls`, set in `ignition/modules/curves.ts`. Until it does, `StateBls` rejects every
  cross-chain proof. The oracle also has to read the right State for a given identity, because
  both States on a chain share a `defaultIdType`.
- On a chain whose Ignition journal already records `StateLibModule#StateLib`, `StateBls` links
  that recorded deployment. Ignition reuses it without comparing bytecode, so confirm it matches
  the current `StateLib` before relying on it.

## Run tests

```shell
npx hardhat test
```

Run tests with gas statistics report:

```shell
REPORT_GAS=true npx hardhat test
```

Run tests with gas statistics and costs report:

```shell
COINMARKETCAP_KEY=<<your coinmarketcap key>> REPORT_GAS=true npx hardhat test
```

## Circuits needed for some maintenance and upgrade scripts

For some of the scripts you need to download the zk circuits for generation and verification of the proofs.
Download the zk circuits into `./scripts/upgrade/verifiers/helpers/circuits` by running `./scripts/upgrade/verifiers/helpers/dl_circuits.sh`. This will download the latest files from `https://circuits.privado.id/latest.zip`

    ```bash
    cd ./scripts/upgrade/verifiers/helpers
    ./dl_circuits.sh
    ```

## Other Hardhat commands

```shell
npx hardhat accounts
npx hardhat compile
npx hardhat clean
npx hardhat node
npx hardhat help
```

## Publish contracts to npm

```shell
cd contracts
npm publish
```

## License

This repository is part of the iden3 project copyright 2025 0KIMS Association and published under GPL-3.0 license. Please check the LICENSE file for more details.
