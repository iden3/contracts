import {
  packGlobalStateUpdateWithSignature,
  packIdentityStateUpdateWithSignature,
  type GlobalStateMessage,
  type IdentityStateMessage,
} from "../utils/packData";
import { expect } from "chai";
import { Contract, ZeroAddress, type Signer } from "ethers";
import { network } from "hardhat";
import { getChainId } from "../../helpers/helperUtils";
import { chainIdInfoMap } from "../../helpers/constants";
import { crossChainProofValidatorModules } from "../../ignition";
import { CURVES, type CurveSpec, type PoseidonCurve } from "../../ignition/modules/curves";

const { ethers, networkHelpers, ignition } = await network.connect();

// Literals, not the curve registry: deployed validators and every existing oracle signature depend
// on these values, so a change to a registry domain has to fail the tests.
const PINNED: Partial<
  Record<PoseidonCurve, { domain: CurveSpec["crossChainProofDomain"]; separator: string }>
> = {
  bn128: {
    domain: { name: "StateInfo", version: "1" },
    separator: "0x8527da048e43024e3333e2ce74c1e26e7f646eaa0cb856741ecd23cec214f826",
  },
  bls12381: {
    domain: { name: "StateInfoBls", version: "1" },
    separator: "0x11c52b93bff4267ca25a62282f47788485eb6a9eac37c4147646b6aca7bb1d33",
  },
};

// A curve without a pin still runs every case, and fails the separator case until it has one.
const signingDomain = ({ curve, crossChainProofDomain }: CurveSpec) =>
  PINNED[curve]?.domain ?? crossChainProofDomain;

for (const spec of Object.values(CURVES)) {
  const domain = signingDomain(spec);

  const signGlobalState = (
    message: GlobalStateMessage,
    signer: Signer,
    tamperWithMessage = false,
    invalidSignature = false,
  ) =>
    packGlobalStateUpdateWithSignature(
      message,
      signer,
      tamperWithMessage,
      invalidSignature,
      domain,
    );
  const signIdentityState = (
    message: IdentityStateMessage,
    signer: Signer,
    tamperWithMessage = false,
    invalidSignature = false,
  ) =>
    packIdentityStateUpdateWithSignature(
      message,
      signer,
      tamperWithMessage,
      invalidSignature,
      domain,
    );

  describe(`Process cross-chain proof (${spec.curve})`, function () {
    let crossChainProofValidator: Contract;
    let signer, signer2, signer3;

    async function deployContractsFixture() {
      [signer, signer2, signer3] = await ethers.getSigners();

      const chainId = await getChainId();
      const oracleSigningAddress = chainIdInfoMap.get(chainId)!.oracleSigningAddress;
      const validatorModule = crossChainProofValidatorModules[spec.curve];

      crossChainProofValidator = (
        await ignition.deploy(validatorModule, {
          parameters: { [validatorModule.id]: { oracleSigningAddress } },
        })
      ).crossChainProofValidator;

      await crossChainProofValidator.setLegacyOracleSigningAddress(signer2.address);
    }

    beforeEach(async function () {
      await networkHelpers.loadFixture(deployContractsFixture);
    });

    it(`keeps the ${spec.curve} domain separator`, async function () {
      expect(await crossChainProofValidator.DOMAIN_SEPARATOR()).to.equal(
        PINNED[spec.curve]?.separator,
      );
    });

    it("rejects signatures made for every other curve's domain", async function () {
      const otherCurves = Object.values(CURVES).filter((other) => other.curve !== spec.curve);
      expect(otherCurves).to.not.be.empty;
      const timestamp = BigInt(Math.floor(Date.now() / 1000));
      const gsm: GlobalStateMessage = {
        timestamp,
        idType: "0x01A1",
        root: 123n,
        replacedAtTimestamp: 0n,
      };
      const ism: IdentityStateMessage = {
        timestamp,
        id: 25061242388220042378440625585145526395156084635704446088069097186261377537n,
        state: 456n,
        replacedAtTimestamp: 0n,
      };

      // The same messages are accepted under this curve's domain, so only the domain is at fault.
      const gsu = await signGlobalState(gsm, signer);
      const isu = await signIdentityState(ism, signer);
      expect((await crossChainProofValidator.processGlobalStateProof(gsu)).root).to.equal(gsm.root);
      expect((await crossChainProofValidator.processIdentityStateProof(isu)).state).to.equal(
        ism.state,
      );

      for (const other of otherCurves) {
        const otherDomain = signingDomain(other);
        const otherGsu = await packGlobalStateUpdateWithSignature(
          gsm,
          signer,
          false,
          false,
          otherDomain,
        );
        const otherIsu = await packIdentityStateUpdateWithSignature(
          ism,
          signer,
          false,
          false,
          otherDomain,
        );

        await expect(
          crossChainProofValidator.processGlobalStateProof(otherGsu),
        ).to.be.revertedWithCustomError(
          crossChainProofValidator,
          "GlobalStateProofSigningAddressInvalid",
        );
        await expect(
          crossChainProofValidator.processIdentityStateProof(otherIsu),
        ).to.be.revertedWithCustomError(
          crossChainProofValidator,
          "IdentityStateProofSigningAddressInvalid",
        );
      }
    });

    it("Should process the messages without replacedAtTimestamp", async function () {
      const currentTimestamp = BigInt(Math.floor(Date.now() / 1000));

      const gsm: GlobalStateMessage = {
        timestamp: currentTimestamp,
        idType: "0x01A1",
        root: 0n,
        replacedAtTimestamp: 0n,
      };

      const ism: IdentityStateMessage = {
        timestamp: currentTimestamp,
        id: 25061242388220042378440625585145526395156084635704446088069097186261377537n,
        state: 289901420135126415231045754640573166676181332861318949204015443942679340619n,
        replacedAtTimestamp: 0n,
      };

      const gsu = await signGlobalState(gsm, signer);
      const isu = await signIdentityState(ism, signer);

      const gspResult = await crossChainProofValidator.processGlobalStateProof(gsu);
      const ispResult = await crossChainProofValidator.processIdentityStateProof(isu);

      // result should be equal to timestamp from oracle as far as replacedAtTimestamp is zero in the messages
      expect(gspResult.replacedAtTimestamp).to.equal(gsm.timestamp);
      expect(ispResult.replacedAtTimestamp).to.equal(ism.timestamp);

      const gsu2 = await signGlobalState(gsm, signer2);
      const isu2 = await signIdentityState(ism, signer2);

      await expect(crossChainProofValidator.processGlobalStateProof(gsu2)).not.to.be.revert(ethers);
      await expect(crossChainProofValidator.processIdentityStateProof(isu2)).not.to.be.revert(
        ethers,
      );
    });

    it("Should process the messages with replacedAtTimestamp", async function () {
      const currentTimestamp = BigInt(Math.floor(Date.now() / 1000));

      const gsm: GlobalStateMessage = {
        timestamp: currentTimestamp,
        idType: "0x01A1",
        root: 0n,
        replacedAtTimestamp: 100n,
      };

      const ism: IdentityStateMessage = {
        timestamp: currentTimestamp,
        id: 25061242388220042378440625585145526395156084635704446088069097186261377537n,
        state: 289901420135126415231045754640573166676181332861318949204015443942679340619n,
        replacedAtTimestamp: 100n,
      };

      const gsu = await signGlobalState(gsm, signer);
      const isu = await signIdentityState(ism, signer);

      const gspResult = await crossChainProofValidator.processGlobalStateProof(gsu);
      const ispResult = await crossChainProofValidator.processIdentityStateProof(isu);

      // result should be equal replacedAtTimestamp in the messages
      expect(gspResult.replacedAtTimestamp).to.equal(gsm.replacedAtTimestamp);
      expect(ispResult.replacedAtTimestamp).to.equal(ism.replacedAtTimestamp);
    });

    it("Oracle timestamp should not be in the past", async function () {
      const currentTimestamp = BigInt(Math.floor(Date.now() / 1000));

      const ism: IdentityStateMessage = {
        timestamp: currentTimestamp - 10n ** 6n,
        id: 25061242388220042378440625585145526395156084635704446088069097186261377537n,
        state: 289901420135126415231045754640573166676181332861318949204015443942679340619n,
        replacedAtTimestamp: 0n,
      };

      const proof = await signIdentityState(ism, signer);
      await expect(
        crossChainProofValidator.processIdentityStateProof(proof),
      ).to.be.revertedWithCustomError(crossChainProofValidator, "OracleTimestampCannotBeInThePast");
    });

    it("Oracle replacedAtTimestamp or oracle timestamp cannot be in the future", async function () {
      const currentTimestamp = BigInt(Math.floor(Date.now() / 1000));

      const gsm: GlobalStateMessage = {
        timestamp: currentTimestamp,
        idType: "0x01A1",
        root: 0n,
        replacedAtTimestamp: currentTimestamp + 10n ** 6n,
      };

      let proof = await signGlobalState(gsm, signer);
      await expect(
        crossChainProofValidator.processGlobalStateProof(proof),
      ).to.be.revertedWithCustomError(
        crossChainProofValidator,
        "OracleReplacedAtTimestampCannotBeInTheFuture",
      );

      const ism: IdentityStateMessage = {
        timestamp: currentTimestamp + 10n ** 6n,
        id: 25061242388220042378440625585145526395156084635704446088069097186261377537n,
        state: 289901420135126415231045754640573166676181332861318949204015443942679340619n,
        replacedAtTimestamp: 0n,
      };

      proof = await signIdentityState(ism, signer);
      await expect(
        crossChainProofValidator.processIdentityStateProof(proof),
      ).to.be.revertedWithCustomError(
        crossChainProofValidator,
        "OracleReplacedAtTimestampCannotBeInTheFuture",
      );
    });

    it("Should fail to verify a message which was tampered with", async function () {
      const currentTimestamp = BigInt(Math.floor(Date.now() / 1000));

      const gsm: GlobalStateMessage = {
        timestamp: currentTimestamp,
        idType: "0x01A1",
        root: 0n,
        replacedAtTimestamp: currentTimestamp + 10n ** 6n,
      };

      let proof = await signGlobalState(gsm, signer, true);
      await expect(
        crossChainProofValidator.processGlobalStateProof(proof),
      ).to.be.revertedWithCustomError(
        crossChainProofValidator,
        "GlobalStateProofSigningAddressInvalid",
      );

      const ism: IdentityStateMessage = {
        timestamp: currentTimestamp,
        id: 25061242388220042378440625585145526395156084635704446088069097186261377537n,
        state: 289901420135126415231045754640573166676181332861318949204015443942679340619n,
        replacedAtTimestamp: 0n,
      };

      proof = await signIdentityState(ism, signer, true);
      await expect(
        crossChainProofValidator.processIdentityStateProof(proof),
      ).to.be.revertedWithCustomError(
        crossChainProofValidator,
        "IdentityStateProofSigningAddressInvalid",
      );
    });

    it("Should fail to verify a message which signature is invalid", async function () {
      const currentTimestamp = BigInt(Math.floor(Date.now() / 1000));

      const gsm: GlobalStateMessage = {
        timestamp: currentTimestamp,
        idType: "0x01A1",
        root: 0n,
        replacedAtTimestamp: currentTimestamp + 10n ** 6n,
      };

      let proof = await signGlobalState(gsm, signer, false, true);
      await expect(
        crossChainProofValidator.processGlobalStateProof(proof),
      ).to.be.revertedWithCustomError(crossChainProofValidator, "GlobalStateProofInvalid");

      const ism: IdentityStateMessage = {
        timestamp: currentTimestamp,
        id: 25061242388220042378440625585145526395156084635704446088069097186261377537n,
        state: 289901420135126415231045754640573166676181332861318949204015443942679340619n,
        replacedAtTimestamp: 0n,
      };

      proof = await signIdentityState(ism, signer, false, true);
      await expect(
        crossChainProofValidator.processIdentityStateProof(proof),
      ).to.be.revertedWithCustomError(crossChainProofValidator, "IdentityStateProofInvalid");
    });

    it("Should process the message signed by the legacy oracle signing address", async function () {
      const currentTimestamp = BigInt(Math.floor(Date.now() / 1000));

      const gsm: GlobalStateMessage = {
        timestamp: currentTimestamp,
        idType: "0x01A1",
        root: 0n,
        replacedAtTimestamp: 0n,
      };

      const ism: IdentityStateMessage = {
        timestamp: currentTimestamp,
        id: 25061242388220042378440625585145526395156084635704446088069097186261377537n,
        state: 289901420135126415231045754640573166676181332861318949204015443942679340619n,
        replacedAtTimestamp: 0n,
      };

      const gsu = await signGlobalState(gsm, signer2);
      const isu = await signIdentityState(ism, signer2);

      const gspResult = await crossChainProofValidator.processGlobalStateProof(gsu);
      const ispResult = await crossChainProofValidator.processIdentityStateProof(isu);

      // result should be equal to timestamp from oracle as far as replacedAtTimestamp is zero in the messages
      expect(gspResult.replacedAtTimestamp).to.equal(gsm.timestamp);
      expect(ispResult.replacedAtTimestamp).to.equal(ism.timestamp);
    });

    it("Should fail if the message is signed by the legacy oracle signing address and legacy oracle signing address is disabled", async function () {
      const currentTimestamp = BigInt(Math.floor(Date.now() / 1000));

      const gsm: GlobalStateMessage = {
        timestamp: currentTimestamp,
        idType: "0x01A1",
        root: 0n,
        replacedAtTimestamp: 0n,
      };

      const ism: IdentityStateMessage = {
        timestamp: currentTimestamp,
        id: 25061242388220042378440625585145526395156084635704446088069097186261377537n,
        state: 289901420135126415231045754640573166676181332861318949204015443942679340619n,
        replacedAtTimestamp: 0n,
      };
      const gsu = await signGlobalState(gsm, signer2);
      const isu = await signIdentityState(ism, signer2);
      await crossChainProofValidator.disableLegacyOracleSigningAddress();
      await expect(crossChainProofValidator.processGlobalStateProof(gsu))
        .to.be.revertedWithCustomError(
          crossChainProofValidator,
          "GlobalStateProofSigningAddressInvalid",
        )
        .withArgs(signer2.address);
      await expect(crossChainProofValidator.processIdentityStateProof(isu))
        .to.be.revertedWithCustomError(
          crossChainProofValidator,
          "IdentityStateProofSigningAddressInvalid",
        )
        .withArgs(signer2.address);
    });

    it("Should fail if signed by wrong oracle signing address", async function () {
      const currentTimestamp = BigInt(Math.floor(Date.now() / 1000));

      const gsm: GlobalStateMessage = {
        timestamp: currentTimestamp,
        idType: "0x01A1",
        root: 0n,
        replacedAtTimestamp: 0n,
      };

      const ism: IdentityStateMessage = {
        timestamp: currentTimestamp,
        id: 25061242388220042378440625585145526395156084635704446088069097186261377537n,
        state: 289901420135126415231045754640573166676181332861318949204015443942679340619n,
        replacedAtTimestamp: 0n,
      };

      const gsu = await signGlobalState(gsm, signer3);
      const isu = await signIdentityState(ism, signer3);

      await expect(crossChainProofValidator.processGlobalStateProof(gsu))
        .to.be.revertedWithCustomError(
          crossChainProofValidator,
          "GlobalStateProofSigningAddressInvalid",
        )
        .withArgs(signer3.address);
      await expect(crossChainProofValidator.processIdentityStateProof(isu))
        .to.be.revertedWithCustomError(
          crossChainProofValidator,
          "IdentityStateProofSigningAddressInvalid",
        )
        .withArgs(signer3.address);
    });
  });

  describe(`Oracle signing address validation (${spec.curve})`, function () {
    let CrossChainProofValidatorFactory;
    let crossChainProofValidator;
    let signer, signer2;
    const oracleSigningAddress = "0x1234567890123456789012345678901234567890";
    const contractName = "CrossChainProofValidator";

    before(async function () {
      [signer, signer2] = await ethers.getSigners();
      CrossChainProofValidatorFactory = await ethers.getContractFactory(contractName);
    });

    it("should revert when deploying with zero oracle signing address", async function () {
      await expect(
        CrossChainProofValidatorFactory.deploy(domain.name, domain.version, ZeroAddress),
      ).to.be.revertedWithCustomError(
        CrossChainProofValidatorFactory,
        "OracleSigningAddressShouldNotBeZero",
      );
    });

    it("should not revert when deploying with zero legacy oracle signing address", async function () {
      crossChainProofValidator = await CrossChainProofValidatorFactory.deploy(
        domain.name,
        domain.version,
        oracleSigningAddress,
      );
      await crossChainProofValidator.setLegacyOracleSigningAddress(signer2.address);
      await expect(crossChainProofValidator.waitForDeployment()).to.not.be.revert(ethers);
    });

    it("should deploy with correct parameters", async function () {
      crossChainProofValidator = await CrossChainProofValidatorFactory.deploy(
        domain.name,
        domain.version,
        oracleSigningAddress,
      );
      await crossChainProofValidator.waitForDeployment();
      expect(await crossChainProofValidator.getOracleSigningAddress()).to.equal(
        oracleSigningAddress,
      );
    });

    it("should set a new oracle signing address", async function () {
      await crossChainProofValidator.setOracleSigningAddress(signer.address);
      expect(await crossChainProofValidator.getOracleSigningAddress()).to.equal(signer.address);
      await expect(
        crossChainProofValidator.connect(signer2).setOracleSigningAddress(signer.address),
      ).to.be.revertedWithCustomError(crossChainProofValidator, "OwnableUnauthorizedAccount");
    });

    it("should revert when setting oracle signing address to zero", async function () {
      await expect(
        crossChainProofValidator.setOracleSigningAddress(ZeroAddress),
      ).to.be.revertedWithCustomError(
        crossChainProofValidator,
        "OracleSigningAddressShouldNotBeZero",
      );
    });

    it("should set legacy oracle signing address", async function () {
      await crossChainProofValidator.setLegacyOracleSigningAddress(signer.address);
      expect(await crossChainProofValidator.getLegacyOracleSigningAddress()).to.equal(
        signer.address,
      );
      await expect(
        crossChainProofValidator.connect(signer2).setLegacyOracleSigningAddress(signer.address),
      ).to.be.revertedWithCustomError(crossChainProofValidator, "OwnableUnauthorizedAccount");
      await expect(
        crossChainProofValidator.setLegacyOracleSigningAddress(ZeroAddress),
      ).to.be.revertedWithCustomError(
        crossChainProofValidator,
        "OracleSigningAddressShouldNotBeZero",
      );
    });

    it("should disable legacy oracle signing address", async function () {
      await crossChainProofValidator.disableLegacyOracleSigningAddress();
      expect(await crossChainProofValidator.getLegacyOracleSigningAddress()).to.equal(ZeroAddress);
      await expect(
        crossChainProofValidator.connect(signer2).disableLegacyOracleSigningAddress(),
      ).to.be.revertedWithCustomError(crossChainProofValidator, "OwnableUnauthorizedAccount");
    });
  });
}
