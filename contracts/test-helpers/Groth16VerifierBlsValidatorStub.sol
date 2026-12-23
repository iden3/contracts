// SPDX-License-Identifier: GPL-3.0
pragma solidity 0.8.27;

import {IGroth16VerifierBls} from "../interfaces/IGroth16VerifierBls.sol";

contract Groth16VerifierBlsValidatorStub is IGroth16VerifierBls {
    bool private verifyResult;

    constructor() {
        verifyResult = true;
    }

    function verify(
        uint256[4] calldata,
        uint256[8] calldata,
        uint256[4] calldata,
        uint256[] calldata
    ) external view returns (bool r) {
        return verifyResult;
    }

    // solhint-disable-next-line func-name-mixedcase
    function stub_setVerifyResult(bool result) external {
        verifyResult = result;
    }
}
