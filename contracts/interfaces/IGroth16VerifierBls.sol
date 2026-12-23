// SPDX-License-Identifier: GPL-3.0
pragma solidity 0.8.27;

/**
 * @dev IGroth16VerifierBls. Interface for verification of groth16 proofs on the BLS12-381 curve.
 * Points are encoded as the EIP-2537 precompiled contracts take them. A base field element
 * is two words (64 bytes big endian), a G1 point is x, y (4 words) and a G2 point is
 * x.c0, x.c1, y.c0, y.c1 (8 words).
 */
interface IGroth16VerifierBls {
    /**
     * @dev Verify the circuit with the groth16 proof π=([πa]1,[πb]2,[πc]1).
     * @param a πa element of the groth16 proof.
     * @param b πb element of the groth16 proof.
     * @param c πc element of the groth16 proof.
     * @param signals Public inputs and outputs of the circuit.
     * @return r true if the proof is verified.
     */
    function verify(
        uint256[4] calldata a,
        uint256[8] calldata b,
        uint256[4] calldata c,
        uint256[] calldata signals
    ) external view returns (bool r);
}
