// SPDX-License-Identifier: GPL-3.0
pragma solidity 0.8.27;

import {State} from "./State.sol";
import {IStateTransitionVerifierBls} from "../interfaces/IStateTransitionVerifierBls.sol";
import {GenesisUtils} from "../lib/GenesisUtils.sol";

/**
 * @title Set and get states for each identity, with ZK state transitions proven on BLS12-381
 * @dev Deploy it with SmtLib and PoseidonUnit1L linked to the BLS12-381 Poseidon libraries.
 * The inherited BN254 {State-transitState} is disabled, so the verifier given to
 * {State-initialize} is never called.
 */
contract StateBls is State {
    /// @custom:storage-location erc7201:iden3.storage.StateBls
    struct StateBlsStorage {
        IStateTransitionVerifierBls _verifier;
    }

    // keccak256(abi.encode(uint256(keccak256("iden3.storage.StateBls")) - 1))
    //  & ~bytes32(uint256(0xff));
    // solhint-disable-next-line const-name-snakecase
    bytes32 private constant StateBlsStorageLocation =
        0x73498de5040ed0a2e900cd7f026bf6977caad656b308fd5b833b9ec60b8b9700;

    function _getStateBlsStorage() private pure returns (StateBlsStorage storage $) {
        // solhint-disable-next-line no-inline-assembly
        assembly {
            $.slot := StateBlsStorageLocation
        }
    }

    /**
     * @dev Set BLS12-381 ZKP verifier contract address
     * @param newVerifierAddr Verifier contract address
     */
    function setVerifierBls(address newVerifierAddr) external onlyOwner {
        _getStateBlsStorage()._verifier = IStateTransitionVerifierBls(newVerifierAddr);
    }

    /**
     * @dev Change the state of an identity (transit to the new state) with ZKP ownership check.
     * @param id Identity
     * @param oldState Previous identity state
     * @param newState New identity state
     * @param isOldStateGenesis Is the previous state genesis?
     * @param a ZKP proof field
     * @param b ZKP proof field
     * @param c ZKP proof field
     */
    function transitState(
        uint256 id,
        uint256 oldState,
        uint256 newState,
        bool isOldStateGenesis,
        uint256[4] memory a,
        uint256[8] memory b,
        uint256[4] memory c
    ) public {
        // Check if the id type is supported
        getIdTypeIfSupported(id);
        // Ethereum-based identities prove ownership via msg.sender (transitStateGeneric),
        // not via a ZK proof, so the ZK transition path is blocked for them.
        require(
            !GenesisUtils.hasEthIdentityShape(id),
            "ZK state transition is not allowed for Ethereum-based identities"
        );
        IStateTransitionVerifierBls verifierBls = _getStateBlsStorage()._verifier;
        require(address(verifierBls) != address(0), "BLS verifier is not set");
        uint256[4] memory input = [id, oldState, newState, uint256(isOldStateGenesis ? 1 : 0)];
        require(
            verifierBls.verifyProof(a, b, c, input),
            "Zero-knowledge proof of state transition is not valid"
        );

        _transitState(id, oldState, newState, isOldStateGenesis);
    }

    /**
     * @dev Disabled. State transitions on this contract take a BLS12-381 proof.
     * Without this override a BN254 verifier could write to the same GIST.
     * NOTE: it is not declared `pure`, so it keeps the ABI it has in {State}.
     */
    function transitState(
        uint256,
        uint256,
        uint256,
        bool,
        uint256[2] memory,
        uint256[2][2] memory,
        uint256[2] memory
    ) public override {
        revert("BN254 state transition is not supported");
    }

    /**
     * @dev Get BLS12-381 ZKP verifier contract address
     * @return verifier contract address
     */
    function getVerifierBls() external view returns (address) {
        return address(_getStateBlsStorage()._verifier);
    }
}
