import { expect } from "chai";
import {
  getAuthValidatorStateAddress,
  prepareInputsBls,
  publishEthIdentityState,
} from "../../utils/state-utils";
import { packZKProofBls } from "../../utils/packData";
import { chainIdInfoMap, contractsInfo } from "../../../helpers/constants";
import { network } from "hardhat";
import { getChainId } from "../../../helpers/helperUtils";
import { AuthV4_8_32ValidatorWithGroth16VerifierStubModule } from "../../../ignition/modules/deployEverythingBasicStrategy/testHelpers";

const { ethers, networkHelpers, ignition } = await network.connect();

// ERC-7201 location of AuthV4_8_32ValidatorStorage.
const STORAGE_LOCATION = "0x7e7b08dd29453051fbaa0e163454e41fe519a862bc36e91a2b395aca8e2a7100";

const testCases: any[] = [
  {
    name: "Validate AuthV4_8_32",
    sender: "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266",
    userID: 23273167900576580892722615617815475823351560716009055944677723144398443009n,
  },
  {
    name: "Validation of Gist root not found",
    sender: "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266",
    userID: 23273167900576580892722615617815475823351560716009055944677723144398443009n,
    gistRoot: 2n,
    errorMessage: "GIST root entry not found",
  },
];

// The stub verifier accepts any proof, so only the public signals matter.
function stubProof(userID: bigint, gistRoot: bigint | string, challenge?: string) {
  const proof = {
    pub_signals: [
      userID,
      challenge || "0x0000000000000000000000000000000000000000000000000000000000000001",
      gistRoot,
    ],
    proof: {
      pi_a: ["0", "0", "0"],
      pi_b: [
        ["0", "0"],
        ["0", "0"],
        ["0", "0"],
      ],
      pi_c: ["0", "0", "0"],
      protocol: "groth16",
      curve: "bls12381",
    },
  };

  const { inputs, pi_a, pi_b, pi_c } = prepareInputsBls(proof);
  return packZKProofBls(inputs, pi_a, pi_b, pi_c);
}

describe("Auth V4_8_32 Validator", function () {
  let state: any, authV4_8_32validator;

  async function deployContractsFixture() {
    const chainId = await getChainId();
    const oracleSigningAddress = chainIdInfoMap.get(chainId)?.oracleSigningAddress;

    const parameters: any = {
      CrossChainProofValidatorBlsModule: {
        oracleSigningAddress: oracleSigningAddress,
      },
      StateBlsProxyModule: {
        defaultIdType: "0x0112",
      },
    };

    const { state: stateContract, authV4_8_32Validator: validator } = await ignition.deploy(
      AuthV4_8_32ValidatorWithGroth16VerifierStubModule,
      {
        parameters: parameters,
      },
    );

    // Moves the GIST past its initial root 0, so a zero gistRoot is a replaced, unexpired root.
    await publishEthIdentityState(ethers, stateContract);

    return {
      stateContract,
      validator,
    };
  }

  beforeEach(async () => {
    ({ stateContract: state, validator: authV4_8_32validator } =
      await networkHelpers.loadFixture(deployContractsFixture));
  });

  for (const test of testCases) {
    it(test.name, async function () {
      this.timeout(50000);

      const zkProof = stubProof(test.userID, test.gistRoot || "0", test.challenge);
      const data = "0x00";

      if (test.errorMessage) {
        await expect(authV4_8_32validator.verify(test.sender, zkProof, data)).to.be.rejectedWith(
          test.errorMessage,
        );
      } else if (test.errorMessage === "") {
        await expect(authV4_8_32validator.verify(test.sender, zkProof, data)).to.be.reverted;
      } else {
        const result = await authV4_8_32validator.verify(test.sender, zkProof, data);

        expect(result[0]).to.be.equal(test.userID);
      }
    });
  }

  it("is configured with the BLS State", async () => {
    const address = await getAuthValidatorStateAddress(
      ethers,
      authV4_8_32validator,
      STORAGE_LOCATION,
    );
    expect(address).to.equal(await state.getAddress());

    // Only StateBls has a BLS verifier, so this reverts on the BN254 State.
    const stateBls = await ethers.getContractAt("StateBls", address);
    expect(await stateBls.getVerifierBls()).to.not.equal(ethers.ZeroAddress);
  });

  it("accepts the current GIST root of the State", async () => {
    const { userID, sender } = testCases[0];
    const gistRoot = await state.getGISTRoot();
    expect(gistRoot).to.not.equal(0n);

    const result = await authV4_8_32validator.verify(sender, stubProof(userID, gistRoot), "0x00");

    expect(result[0]).to.be.equal(userID);
  });

  it("check version", async () => {
    const version = await authV4_8_32validator.version();
    expect(version).to.be.equal(contractsInfo.VALIDATOR_AUTH_V4_8_32.version);
  });
});
