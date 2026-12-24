// SPDX-License-Identifier: GPL-3.0
pragma solidity 0.8.27;

import {IStateTransitionVerifierBls} from "../interfaces/IStateTransitionVerifierBls.sol";

contract Groth16VerifierBlsStub is IStateTransitionVerifierBls {
    bool private verifyResult;
    // Zero accepts any proof and public inputs.
    bytes32 private expectedCallHash;

    constructor() {
        verifyResult = true;
    }

    function verifyProof(
        uint256[4] calldata a,
        uint256[8] calldata b,
        uint256[4] calldata c,
        uint256[4] calldata input
    ) external view returns (bool r) {
        if (expectedCallHash != 0 && expectedCallHash != keccak256(abi.encode(a, b, c, input))) {
            return false;
        }
        return verifyResult;
    }

    // solhint-disable-next-line func-name-mixedcase
    function stub_setVerifyResult(bool result) external {
        verifyResult = result;
    }

    // solhint-disable-next-line func-name-mixedcase
    function stub_expectCall(
        uint256[4] calldata a,
        uint256[8] calldata b,
        uint256[4] calldata c,
        uint256[4] calldata input
    ) external {
        expectedCallHash = keccak256(abi.encode(a, b, c, input));
    }
}
