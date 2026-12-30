// SPDX-License-Identifier: GPL-3.0
pragma solidity 0.8.27;

import {Ownable2StepUpgradeable} from "@openzeppelin/contracts-upgradeable/access/Ownable2StepUpgradeable.sol";
import {ERC165} from "@openzeppelin/contracts/utils/introspection/ERC165.sol";
import {IGroth16VerifierBls} from "../../interfaces/IGroth16VerifierBls.sol";
import {GenesisUtils} from "../../lib/GenesisUtils.sol";
import {IAuthValidator} from "../../interfaces/IAuthValidator.sol";
import {IState} from "../../interfaces/IState.sol";

error VerifierAddressShouldNotBeZero();
error ProofIsNotValid();
error GistRootIsExpired();

/**
 * @dev AuthV4_8_32 validator for auth
 */
contract AuthV4_8_32Validator is Ownable2StepUpgradeable, IAuthValidator, ERC165 {
    struct PubSignals {
        uint256 userID;
        uint256 challenge;
        uint256 gistRoot;
    }

    /**
     * @dev Version of contract
     */
    string public constant VERSION = "1.0.0";

    string internal constant CIRCUIT_ID = "authV4-8-32";

    /// @dev Main storage structure for the contract
    /// @custom:storage-location iden3.storage.AuthV4_8_32Validator
    struct AuthV4_8_32ValidatorStorage {
        mapping(string => IGroth16VerifierBls) _circuitIdToVerifier;
        string[] _supportedCircuitIds;
        IState state;
        uint256 revocationStateExpirationTimeout;
        uint256 proofExpirationTimeout;
        uint256 gistRootExpirationTimeout;
        mapping(string => uint256) _inputNameToIndex;
    }

    // keccak256(abi.encode(uint256(keccak256("iden3.storage.AuthV4_8_32Validator")) - 1))
    //  & ~bytes32(uint256(0xff));
    // solhint-disable-next-line const-name-snakecase
    bytes32 private constant AuthV4_8_32ValidatorStorageLocation =
        0x7e7b08dd29453051fbaa0e163454e41fe519a862bc36e91a2b395aca8e2a7100;

    /// @dev Get the main storage using assembly to ensure specific storage location
    function _getAuthV4_8_32ValidatorStorage()
        private
        pure
        returns (AuthV4_8_32ValidatorStorage storage $)
    {
        // solhint-disable-next-line no-inline-assembly
        assembly {
            $.slot := AuthV4_8_32ValidatorStorageLocation
        }
    }

    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers();
    }

    /**
     * @dev Initialize the contract
     * @param _stateContractAddr Address of the state contract
     * @param _verifierContractAddr Address of the verifier contract
     * @param owner Owner of the contract
     */
    function initialize(
        address _stateContractAddr,
        address _verifierContractAddr,
        address owner
    ) public initializer {
        _initDefaultStateVariables(_stateContractAddr, _verifierContractAddr, CIRCUIT_ID, owner);
    }

    /**
     * @dev Get the version of the contract
     * @return Version of the contract
     */
    function version() public pure override returns (string memory) {
        return VERSION;
    }

    /**
     * @dev Parse the public signals
     * @param inputs Array of public inputs
     * @return Parsed public signals
     */
    function parsePubSignals(uint256[] memory inputs) public pure returns (PubSignals memory) {
        PubSignals memory pubSignals = PubSignals({
            userID: inputs[0],
            challenge: inputs[1],
            gistRoot: inputs[2]
        });

        return pubSignals;
    }

    /**
     * @dev Verify the groth16 proof and check the request query data
     * @param sender Sender of the proof.
     * @param proof Proof packed as bytes to verify.
     * @param params Request query data of the credential to verify.
     * @return userID user ID of public signals as result.
     */
    function verify(
        // solhint-disable-next-line no-unused-vars
        address sender,
        bytes calldata proof,
        // solhint-disable-next-line no-unused-vars
        bytes calldata params
    ) public view override returns (uint256 userID, AuthResponseField[] memory) {
        (
            uint256[] memory inputs,
            uint256[4] memory a,
            uint256[8] memory b,
            uint256[4] memory c
        ) = abi.decode(proof, (uint256[], uint256[4], uint256[8], uint256[4]));

        PubSignals memory pubSignals = parsePubSignals(inputs);
        _checkGistRoot(pubSignals.userID, pubSignals.gistRoot);
        _verifyZKP(inputs, a, b, c);

        AuthResponseField[] memory authResponseFields = new AuthResponseField[](1);
        authResponseFields[0] = AuthResponseField("challenge", pubSignals.challenge);
        return (pubSignals.userID, authResponseFields);
    }

    /**
     * @dev Get the verifier by circuit id
     * @param circuitId Circuit id
     * @return The verifier
     */
    function getVerifierByCircuitId(
        string memory circuitId
    ) public view virtual returns (IGroth16VerifierBls) {
        return _getAuthV4_8_32ValidatorStorage()._circuitIdToVerifier[circuitId];
    }

    /**
     * @dev Set the expiration timeout for the revocation state
     * @param expirationTimeout The expiration timeout for the revocation state
     */
    function setRevocationStateExpirationTimeout(
        uint256 expirationTimeout
    ) public virtual onlyOwner {
        _getAuthV4_8_32ValidatorStorage().revocationStateExpirationTimeout = expirationTimeout;
    }

    /**
     * @dev Get the expiration timeout for the revocation state
     * @return The expiration timeout for the revocation state
     */
    function getRevocationStateExpirationTimeout() public view virtual returns (uint256) {
        return _getAuthV4_8_32ValidatorStorage().revocationStateExpirationTimeout;
    }

    /**
     * @dev Set the expiration timeout for the proof
     * @param expirationTimeout The expiration timeout for the proof
     */
    function setProofExpirationTimeout(uint256 expirationTimeout) public virtual onlyOwner {
        _getAuthV4_8_32ValidatorStorage().proofExpirationTimeout = expirationTimeout;
    }

    /**
     * @dev Get the expiration timeout for the proof
     * @return The expiration timeout for the proof
     */
    function getProofExpirationTimeout() public view virtual returns (uint256) {
        return _getAuthV4_8_32ValidatorStorage().proofExpirationTimeout;
    }

    /**
     * @dev Set the expiration timeout for the gist root
     * @param expirationTimeout The expiration timeout for the gist root
     */
    function setGISTRootExpirationTimeout(uint256 expirationTimeout) public virtual onlyOwner {
        _getAuthV4_8_32ValidatorStorage().gistRootExpirationTimeout = expirationTimeout;
    }

    /**
     * @dev Get the expiration timeout for the gist root
     * @return The expiration timeout for the gist root
     */
    function getGISTRootExpirationTimeout() public view virtual returns (uint256) {
        return _getAuthV4_8_32ValidatorStorage().gistRootExpirationTimeout;
    }

    /**
     * @dev See {IERC165-supportsInterface}.
     */
    function supportsInterface(bytes4 interfaceId) public view virtual override returns (bool) {
        return
            interfaceId == type(IAuthValidator).interfaceId || super.supportsInterface(interfaceId);
    }

    function _initDefaultStateVariables(
        address _stateContractAddr,
        address _verifierContractAddr,
        string memory circuitId,
        address owner
    ) internal {
        AuthV4_8_32ValidatorStorage storage s = _getAuthV4_8_32ValidatorStorage();

        s.revocationStateExpirationTimeout = 1 hours;
        s.proofExpirationTimeout = 1 hours;
        s.gistRootExpirationTimeout = 1 hours;
        s._supportedCircuitIds = [circuitId];
        s._circuitIdToVerifier[circuitId] = IGroth16VerifierBls(_verifierContractAddr);
        s.state = IState(_stateContractAddr);
        __Ownable_init(owner);
    }

    function _getState() internal view returns (IState) {
        return _getAuthV4_8_32ValidatorStorage().state;
    }

    function _checkGistRoot(uint256 _id, uint256 _gistRoot) internal view {
        AuthV4_8_32ValidatorStorage storage $ = _getAuthV4_8_32ValidatorStorage();
        bytes2 idType = GenesisUtils.getIdType(_id);
        uint256 replacedAt = _getState().getGistRootReplacedAt(idType, _gistRoot);

        if (replacedAt != 0 && block.timestamp > $.gistRootExpirationTimeout + replacedAt) {
            revert GistRootIsExpired();
        }
    }

    function _verifyZKP(
        uint256[] memory inputs,
        uint256[4] memory a,
        uint256[8] memory b,
        uint256[4] memory c
    ) internal view {
        IGroth16VerifierBls g16Verifier = getVerifierByCircuitId(CIRCUIT_ID);
        if (g16Verifier == IGroth16VerifierBls(address(0))) {
            revert VerifierAddressShouldNotBeZero();
        }

        // verify that zkp is valid
        if (!g16Verifier.verify(a, b, c, inputs)) {
            revert ProofIsNotValid();
        }
    }
}
