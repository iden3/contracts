// SPDX-License-Identifier: GPL-3.0
pragma solidity 0.8.27;

/**
 * @dev IStateTransitionVerifierBls. Interface for groth16 state transition proof verification
 * on the BLS12-381 curve.
 * Points are encoded as the EIP-2537 precompiled contracts take them. A base field element
 * is two words (64 bytes big endian), a G1 point is x, y (4 words) and a G2 point is
 * x.c0, x.c1, y.c0, y.c1 (8 words).
 */
interface IStateTransitionVerifierBls {
    /**
     * @dev Verify the state transition circuit with the groth16 proof π=([πa]1,[πb]2,[πc]1).
     * @param a πa element of the groth16 proof.
     * @param b πb element of the groth16 proof.
     * @param c πc element of the groth16 proof.
     * @param input Public inputs of the state transition circuit.
     * @return r true if the verification is passed.
     */
    function verifyProof(
        uint256[4] calldata a,
        uint256[8] calldata b,
        uint256[4] calldata c,
        uint256[4] calldata input
    ) external view returns (bool r);
}
