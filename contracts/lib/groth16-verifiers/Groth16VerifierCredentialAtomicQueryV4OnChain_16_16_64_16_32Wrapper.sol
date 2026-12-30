// SPDX-License-Identifier: GPL-3.0
pragma solidity 0.8.27;

import {Groth16VerifierCredentialAtomicQueryV4OnChain_16_16_64_16_32} from "./Groth16VerifierCredentialAtomicQueryV4OnChain_16_16_64_16_32.sol";
import {IGroth16VerifierBls} from "../../interfaces/IGroth16VerifierBls.sol";

error ExpectedArrayLength(uint256 expected, uint256 actual);

contract Groth16VerifierCredentialAtomicQueryV4OnChain_16_16_64_16_32Wrapper is
    Groth16VerifierCredentialAtomicQueryV4OnChain_16_16_64_16_32,
    IGroth16VerifierBls
{
    /**
     * @dev Number of public signals for atomic query V4 circuit
     */
    uint256 constant PUBSIGNALS_LENGTH = 14;

    /**
     * @dev Verify the circuit with the groth16 proof π=([πa]1,[πb]2,[πc]1).
     * @param a πa element of the groth16 proof.
     * @param b πb element of the groth16 proof.
     * @param c πc element of the groth16 proof.
     * @param signals Public inputs and outputs of the circuit.
     * @return r true if the proof is valid.
     */
    function verify(
        uint256[4] calldata a,
        uint256[8] calldata b,
        uint256[4] calldata c,
        uint256[] calldata signals
    ) public view returns (bool r) {
        uint[PUBSIGNALS_LENGTH] memory pubSignals;

        if (signals.length != PUBSIGNALS_LENGTH) {
            revert ExpectedArrayLength(PUBSIGNALS_LENGTH, signals.length);
        }

        for (uint256 i = 0; i < PUBSIGNALS_LENGTH; i++) {
            pubSignals[i] = signals[i];
        }

        return this.verifyProof(a, b, c, pubSignals);
    }
}
