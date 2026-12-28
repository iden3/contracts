import { expect } from "chai";
import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import { network } from "hardhat";
import { chainIdInfoMap, contractsInfo } from "../../helpers/constants";
import { getChainId, linkUniversalVerifierV4 } from "../../helpers/helperUtils";
import { packZKProofBls } from "../utils/packData";
import { prepareInputsBls, publishEthIdentityState } from "../utils/state-utils";
import authV4Json from "../integration-tests/data/user_genesis_authV4_challenge_sender.json";
import authV4_8_32Json from "../integration-tests/data/user_genesis_authV4_8_32_challenge_sender.json";
import UniversalVerifierModule from "../../ignition/modules/deployEverythingBasicStrategy/universalVerifier";
import UniversalVerifierV4Module from "../../ignition/modules/deployEverythingBasicStrategy/universalVerifierV4";
import AuthV4ValidatorModule from "../../ignition/modules/deployEverythingBasicStrategy/authV4Validator";
import AuthV4_8_32ValidatorModule from "../../ignition/modules/deployEverythingBasicStrategy/authV4_8_32Validator";
import CredentialAtomicQueryV4ValidatorModule from "../../ignition/modules/deployEverythingBasicStrategy/credentialAtomicQueryV4Validator";
import EthIdentityValidatorModule from "../../ignition/modules/deployEverythingBasicStrategy/ethIdentityValidator";
import { RequestValidatorStubModule } from "../../ignition/modules/deployEverythingBasicStrategy/testHelpers";
import Create2AddressAnchorModule from "../../ignition/modules/create2AddressAnchor";
import ProductionUniversalVerifierV4Module, {
  UniversalVerifierV4FinalImplementationModule,
  UniversalVerifierV4ProxyModule,
} from "../../ignition/modules/universalVerifierV4";
import { VerifierLibModule } from "../../ignition/modules/universalVerifier";

const { ethers, networkHelpers, ignition } = await network.connect();

// One deployment, so that both verifiers and every validator that needs a BLS12-381 State share it.
const UniversalVerifierV4StackModule = buildModule("UniversalVerifierV4StackModule", (m) => {
  const v4 = m.useModule(UniversalVerifierV4Module);
  const bn254 = m.useModule(UniversalVerifierModule);
  const { authV4Validator } = m.useModule(AuthV4ValidatorModule);
  const { authV4_8_32Validator } = m.useModule(AuthV4_8_32ValidatorModule);
  const { credentialAtomicQueryV4Validator } = m.useModule(CredentialAtomicQueryV4ValidatorModule);
  const { ethIdentityValidator } = m.useModule(EthIdentityValidatorModule);
  const { requestValidatorStub } = m.useModule(RequestValidatorStubModule);

  return {
    verifier: v4.universalVerifier,
    stateBls: v4.state,
    bn254Verifier: bn254.universalVerifier,
    bn254State: bn254.state,
    authV4Validator,
    authV4_8_32Validator,
    credentialAtomicQueryV4Validator,
    ethIdentityValidator,
    requestValidatorStub,
  };
});

// The proofs in the fixtures are real, made with the circuits repo's test identity. Their GIST
// root is the one publishEthIdentityState leaves in a new State, and their challenge is
// challengeOf(signers[1], responsesFor(1)).
const replayCases = [
  { authMethod: "authV4", json: authV4Json },
  { authMethod: "authV4-8-32", json: authV4_8_32Json },
];

function authResponseOf(authMethod: string, json: typeof authV4Json) {
  const { inputs, pi_a, pi_b, pi_c } = prepareInputsBls(json);
  return { authMethod, proof: packZKProofBls(inputs, pi_a, pi_b, pi_c) };
}

const responsesFor = (requestId: number) => [{ requestId, proof: "0x", metadata: "0x" }];

function challengeOf(sender: string, responses: ReturnType<typeof responsesFor>): bigint {
  const encoded = ethers.AbiCoder.defaultAbiCoder().encode(
    ["address", "tuple(uint256 requestId, bytes proof, bytes metadata)[]"],
    [sender, responses],
  );
  return BigInt(ethers.keccak256(encoded)) & ((1n << 252n) - 1n);
}

describe("Universal Verifier V4 tests", function () {
  const userId = BigInt(authV4Json.pub_signals[0]);
  const crossChainProofs = "0x";

  async function deployStackFixture() {
    const [owner, accountA, accountB] = await ethers.getSigners();
    const oracleSigningAddress = chainIdInfoMap.get(await getChainId())?.oracleSigningAddress;

    const contracts = await ignition.deploy(UniversalVerifierV4StackModule, {
      parameters: {
        CrossChainProofValidatorModule: { oracleSigningAddress: oracleSigningAddress! },
        CrossChainProofValidatorBlsModule: { oracleSigningAddress: oracleSigningAddress! },
        StateProxyModule: { defaultIdType: "0x0112" },
        StateBlsProxyModule: { defaultIdType: "0x0112" },
      },
    });
    const { verifier, bn254Verifier, requestValidatorStub, stateBls } = contracts;
    await publishEthIdentityState(ethers, stateBls);

    await linkUniversalVerifierV4(verifier, {
      credentialAtomicQueryV4: contracts.credentialAtomicQueryV4Validator.target as string,
      authV4: contracts.authV4Validator.target as string,
      authV4_8_32: contracts.authV4_8_32Validator.target as string,
      ethIdentity: contracts.ethIdentityValidator.target as string,
    });

    // The request side is a stub: these tests are about who may submit an auth proof.
    await requestValidatorStub.stub_setInput("userID", 1);
    await requestValidatorStub.stub_setVerifyResults([
      { name: "userID", value: userId, rawValue: "0x" },
    ]);
    await requestValidatorStub.stub_setRequestParams(
      ["0x"],
      [
        [
          { name: "groupID", value: 0 },
          { name: "verifierID", value: 0 },
          { name: "nullifierSessionID", value: 0 },
        ],
      ],
    );
    const requests = [1, 2].map((requestId) => ({
      requestId,
      metadata: "0x",
      validator: requestValidatorStub.target,
      creator: owner.address,
      params: "0x",
    }));
    for (const v of [verifier, bn254Verifier]) {
      await v.addValidatorToWhitelist(requestValidatorStub.target);
      await v.setRequests(requests);
    }

    return { ...contracts, owner, accountA, accountB };
  }

  const fixture = () => networkHelpers.loadFixture(deployStackFixture);

  describe("Configuration", function () {
    it("Test get version", async () => {
      const { verifier } = await fixture();

      expect(await verifier.version()).to.equal(contractsInfo.UNIVERSAL_VERIFIER_V4.version);
    });

    it("reads StateBls, not the BN254 State", async () => {
      const { verifier, stateBls, bn254State } = await fixture();

      const address = await verifier.getStateAddress();
      expect(address).to.equal(stateBls.target);
      expect(address).to.not.equal(bn254State.target);
      // Only StateBls has a BLS verifier, so this reverts on the BN254 State.
      const state = await ethers.getContractAt("StateBls", address);
      expect(await state.getVerifierBls()).to.not.equal(ethers.ZeroAddress);
    });

    it("whitelists the V4 request validator", async () => {
      const { verifier, credentialAtomicQueryV4Validator } = await fixture();

      expect(await verifier.isWhitelistedValidator(credentialAtomicQueryV4Validator.target)).to.be
        .true;
    });

    it("registers the V4, Ethereum identity and embedded auth methods", async () => {
      const contracts = await fixture();
      const { verifier } = contracts;

      for (const [authMethod, validator] of [
        ["authV4", contracts.authV4Validator],
        ["authV4-8-32", contracts.authV4_8_32Validator],
        ["ethIdentity", contracts.ethIdentityValidator],
        ["embeddedAuth", verifier],
      ] as const) {
        const registered = await verifier.getAuthMethod(authMethod);
        expect(registered.validator).to.equal(validator.target);
        expect(registered.isActive).to.be.true;
      }
    });

    it("can be linked a second time without reverting", async () => {
      const contracts = await fixture();

      await linkUniversalVerifierV4(contracts.verifier, {
        credentialAtomicQueryV4: contracts.credentialAtomicQueryV4Validator.target as string,
        authV4: contracts.authV4Validator.target as string,
        authV4_8_32: contracts.authV4_8_32Validator.target as string,
        ethIdentity: contracts.ethIdentityValidator.target as string,
      });
    });

    it("lets only the owner register, disable or enable an auth method", async () => {
      const { verifier, authV4Validator, accountB } = await fixture();
      const other = verifier.connect(accountB) as typeof verifier;

      await expect(
        other.setAuthMethod({
          authMethod: "other",
          validator: authV4Validator.target,
          params: "0x",
        }),
      ).to.be.revertedWithCustomError(verifier, "OwnableUnauthorizedAccount");
      await expect(other.disableAuthMethod("authV4")).to.be.revertedWithCustomError(
        verifier,
        "OwnableUnauthorizedAccount",
      );
      await expect(other.enableAuthMethod("authV4")).to.be.revertedWithCustomError(
        verifier,
        "OwnableUnauthorizedAccount",
      );
    });
  });

  describe("Replay of an auth proof", function () {
    for (const { authMethod, json } of replayCases) {
      const authResponse = authResponseOf(authMethod, json);

      it(`${authMethod}: accepted from account A, ChallengeIsInvalid from account B`, async () => {
        const { verifier, accountA, accountB } = await fixture();
        expect(BigInt(json.pub_signals[1])).to.equal(
          challengeOf(accountA.address, responsesFor(1)),
        );

        const submit = (sender: typeof accountA) =>
          (verifier.connect(sender) as typeof verifier).submitResponse(
            authResponse,
            responsesFor(1),
            crossChainProofs,
          );

        await (await submit(accountA)).wait();
        expect((await verifier.getRequestProofStatus(accountA.address, 1)).isVerified).to.be.true;

        await expect(submit(accountB)).to.be.revertedWithCustomError(
          verifier,
          "ChallengeIsInvalid",
        );
        expect((await verifier.getRequestProofStatus(accountB.address, 1)).isVerified).to.be.false;
      });

      it(`${authMethod}: ChallengeIsInvalid from account A for another request`, async () => {
        const { verifier, accountA } = await fixture();

        await expect(
          (verifier.connect(accountA) as typeof verifier).submitResponse(
            authResponse,
            responsesFor(2),
            crossChainProofs,
          ),
        ).to.be.revertedWithCustomError(verifier, "ChallengeIsInvalid");
      });

      // Why UniversalVerifierV4 exists, and proof that the test above is not vacuous.
      it(`${authMethod}: control, UniversalVerifier accepts it from both accounts`, async () => {
        const contracts = await fixture();
        const { bn254Verifier, accountA, accountB } = contracts;
        await bn254Verifier.setAuthMethod({
          authMethod,
          validator:
            authMethod === "authV4"
              ? contracts.authV4Validator.target
              : contracts.authV4_8_32Validator.target,
          params: "0x",
        });

        for (const sender of [accountA, accountB]) {
          await (
            await (bn254Verifier.connect(sender) as typeof bn254Verifier).submitResponse(
              authResponse,
              responsesFor(1),
              crossChainProofs,
            )
          ).wait();
          expect((await bn254Verifier.getRequestProofStatus(sender.address, 1)).isVerified).to.be
            .true;
        }
      });
    }

    // The binding follows the method name, so the AuthV4 validator stands in for the others.
    for (const authMethod of ["authV2", "authV3", "authV3-8-32"]) {
      it(`still binds the challenge to the sender under the name ${authMethod}`, async () => {
        const { verifier, authV4Validator, accountB } = await fixture();
        await verifier.setAuthMethod({
          authMethod,
          validator: authV4Validator.target,
          params: "0x",
        });

        await expect(
          (verifier.connect(accountB) as typeof verifier).submitResponse(
            authResponseOf(authMethod, authV4Json),
            responsesFor(1),
            crossChainProofs,
          ),
        ).to.be.revertedWithCustomError(verifier, "ChallengeIsInvalid");
      });
    }
  });

  describe("ignition/modules deployment on top of an existing StateBls", function () {
    // A chain's journal records an older VerifierLib under VerifierLibModule, and Ignition would
    // link it without comparing bytecode.
    it("links its own VerifierLib, not the one of VerifierLibModule", async () => {
      const BothVerifierLibsModule = buildModule("BothVerifierLibsModule", (m) => ({
        verifierLib: m.useModule(VerifierLibModule).verifierLib,
        verifierLibV4: m.useModule(UniversalVerifierV4FinalImplementationModule).verifierLib,
      }));
      await fixture();

      const { verifierLib, verifierLibV4 } = await ignition.deploy(BothVerifierLibsModule);

      expect(verifierLibV4.target).to.not.equal(verifierLib.target);
    });

    it("upgrades the proxy to a UniversalVerifierV4 that reads StateBls", async () => {
      const contracts = await fixture();
      const { stateBls, owner } = contracts;
      const { create2AddressAnchor } = await ignition.deploy(Create2AddressAnchorModule);
      const parameters: any = {
        Create2AddressAnchorAtModule: { contractAddress: create2AddressAnchor.target },
        UniversalVerifierV4ProxyFirstImplementationModule: { proxyAdminOwner: owner.address },
        StateBlsAtModule: {
          proxyAddress: stateBls.target,
          proxyAdminAddress: ethers.getCreateAddress({
            from: stateBls.target as string,
            nonce: 1,
          }),
        },
      };

      const first = await ignition.deploy(UniversalVerifierV4ProxyModule, { parameters });
      parameters.UniversalVerifierV4AtModule = {
        proxyAddress: first.proxy.target,
        proxyAdminAddress: first.proxyAdmin.target,
      };
      parameters.UniversalVerifierV4NewImplementationAtModule = {
        contractAddress: first.newImplementation.target,
      };
      const { universalVerifier } = await ignition.deploy(ProductionUniversalVerifierV4Module, {
        parameters,
      });

      expect(universalVerifier.target).to.equal(first.proxy.target);
      expect(await universalVerifier.getStateAddress()).to.equal(stateBls.target);
      expect(await universalVerifier.owner()).to.equal(owner.address);
      expect(await universalVerifier.version()).to.equal(
        contractsInfo.UNIVERSAL_VERIFIER_V4.version,
      );

      // An auth method's validator can't be changed, so a missing one must stop the whole linking.
      await expect(
        linkUniversalVerifierV4(universalVerifier, {
          credentialAtomicQueryV4: contracts.credentialAtomicQueryV4Validator.target as string,
          authV4: contracts.authV4Validator.target as string,
          authV4_8_32: contracts.authV4_8_32Validator.target as string,
          ethIdentity: ethers.Wallet.createRandom().address,
        }),
      ).to.be.rejectedWith("No validator deployed at");
      expect(
        await universalVerifier.isWhitelistedValidator(
          contracts.credentialAtomicQueryV4Validator.target,
        ),
      ).to.be.false;
      expect(await universalVerifier.authMethodExists("authV4")).to.be.false;
    });
  });
});
