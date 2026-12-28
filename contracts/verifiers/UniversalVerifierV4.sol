// SPDX-License-Identifier: GPL-3.0
pragma solidity 0.8.27;

import {UniversalVerifier} from "./UniversalVerifier.sol";

/// @title Universal Verifier for the BLS12-381 stack
/// @dev UniversalVerifier that also binds the challenge of the V4 auth methods to the sender.
/// Initialize it with StateBls. The binding follows the name an auth method is registered under,
/// not its validator, so register the AuthV4 validators as "authV4" and "authV4-8-32".
contract UniversalVerifierV4 is UniversalVerifier {
    bytes32 private constant AUTHV4_METHOD_NAME_HASH = keccak256("authV4");
    bytes32 private constant AUTHV4_8_32_METHOD_NAME_HASH = keccak256("authV4-8-32");

    /// @dev See {Verifier-_authMethodBindsChallenge}. Adds authV4 and authV4-8-32.
    function _authMethodBindsChallenge(
        bytes32 authMethodNameHash
    ) internal view virtual override returns (bool) {
        return
            authMethodNameHash == AUTHV4_METHOD_NAME_HASH ||
            authMethodNameHash == AUTHV4_8_32_METHOD_NAME_HASH ||
            super._authMethodBindsChallenge(authMethodNameHash);
    }
}
