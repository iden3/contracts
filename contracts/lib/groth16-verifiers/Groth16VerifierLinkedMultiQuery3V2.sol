// SPDX-License-Identifier: GPL-3.0
/*
    Copyright 2021 0KIMS association.

    This file is generated with [snarkJS](https://github.com/iden3/snarkjs).

    snarkJS is a free software: you can redistribute it and/or modify it
    under the terms of the GNU General Public License as published by
    the Free Software Foundation, either version 3 of the License, or
    (at your option) any later version.

    snarkJS is distributed in the hope that it will be useful, but WITHOUT
    ANY WARRANTY; without even the implied warranty of MERCHANTABILITY
    or FITNESS FOR A PARTICULAR PURPOSE. See the GNU General Public
    License for more details.

    You should have received a copy of the GNU General Public License
    along with snarkJS. If not, see <https://www.gnu.org/licenses/>.
*/

pragma solidity >=0.7.0 <0.9.0;

/*
    Verifier for the BLS12-381 curve.

    It uses the precompiled contracts of EIP-2537, so it only works in chains that have them.

    Points are encoded as those contracts take them. An element of the base field is 64
    bytes big endian (two words, the first one with its 16 top bytes set to zero), a G1
    point is its two coordinates (4 words) and a G2 point is x.c0, x.c1, y.c0, y.c1 (8 words).
    The point at infinity is all zeros.
*/
contract Groth16VerifierLinkedMultiQuery3V2 {
    // Scalar field size
    uint256 constant r    = 52435875175126190479447740508185965837690552500527637822603658699938581184513;

    // Precompiled contracts (EIP-2537)
    uint256 constant BLS12_G1ADD = 0x0b;
    uint256 constant BLS12_G1MSM = 0x0c;
    uint256 constant BLS12_PAIRING_CHECK = 0x0f;

    // Verification Key data
    // The G2 points are stored negated, so that the proof is used as it is received:
    //     e(A, B) * e(alpha, -beta) * e(vk_x, -gamma) * e(C, -delta) == 1
    uint256 constant alpha_0 = 0x00000000000000000000000000000000109ec626226f44e254c1b87e362f26a9;
    uint256 constant alpha_1 = 0xeb114cc100128e7b013c937aefb39130a89a1abbe53a227cb77421ec37453b24;
    uint256 constant alpha_2 = 0x0000000000000000000000000000000018aebb34930de8f02b656b0f7a2c93c2;
    uint256 constant alpha_3 = 0x4f0768eafce6c4f294a3bfd863b04a2636f3bd7a24930d56e3bda119993b8829;
    uint256 constant negBeta_0 = 0x000000000000000000000000000000001780739aa399f570f5a612d0290d1a08;
    uint256 constant negBeta_1 = 0x39671a705165d274cfd7cd7069cdfccdfaf3173722e137c2e4f9f01911e1f077;
    uint256 constant negBeta_2 = 0x0000000000000000000000000000000007b095fdd2ff8eb7d1e9eb5666e2a65f;
    uint256 constant negBeta_3 = 0xc7fec7a75451a0d13e533e6deb2af3c6a803c1a960791b2ddcea17f4a2189dbc;
    uint256 constant negBeta_4 = 0x000000000000000000000000000000001646dc48f7f7c0cca70b3646572e17f7;
    uint256 constant negBeta_5 = 0xb0028973d2a430dc7f2089c27dc4bde41ea560aefe1eb76250745dd3cd6ebaf3;
    uint256 constant negBeta_6 = 0x0000000000000000000000000000000007a877d147abc08e39c16bfbf1a48d20;
    uint256 constant negBeta_7 = 0x0691a5c8e43e6062696e245120a8321ae5e6b997a2731a103b12cdfc0d4c4d72;
    uint256 constant negGamma_0 = 0x00000000000000000000000000000000024aa2b2f08f0a91260805272dc51051;
    uint256 constant negGamma_1 = 0xc6e47ad4fa403b02b4510b647ae3d1770bac0326a805bbefd48056c8c121bdb8;
    uint256 constant negGamma_2 = 0x0000000000000000000000000000000013e02b6052719f607dacd3a088274f65;
    uint256 constant negGamma_3 = 0x596bd0d09920b61ab5da61bbdc7f5049334cf11213945d57e5ac7d055d042b7e;
    uint256 constant negGamma_4 = 0x000000000000000000000000000000000d1b3cc2c7027888be51d9ef691d77bc;
    uint256 constant negGamma_5 = 0xb679afda66c73f17f9ee3837a55024f78c71363275a75d75d86bab79f74782aa;
    uint256 constant negGamma_6 = 0x0000000000000000000000000000000013fa4d4a0ad8b1ce186ed5061789213d;
    uint256 constant negGamma_7 = 0x993923066dddaf1040bc3ff59f825c78df74f2d75467e25e0f55f8a00fa030ed;
    uint256 constant negDelta_0 = 0x0000000000000000000000000000000004ec31439816709d5ff7786709f14954;
    uint256 constant negDelta_1 = 0xec291109cf4f196a0c921a84121af1457bffa5fb6523a61588dbee2f229a9dda;
    uint256 constant negDelta_2 = 0x000000000000000000000000000000000b7f7574f6f8dad1000578ab55f5f2bf;
    uint256 constant negDelta_3 = 0x076b61e0f86aa2526e658abc42191e71d2e96b8cddac476cc605e16e1ccaf1ac;
    uint256 constant negDelta_4 = 0x00000000000000000000000000000000075820f55f9ef8aff11666fd0a18d1e9;
    uint256 constant negDelta_5 = 0x0da222a5982d922436bbb99f03768c87d5857cc6080d2e2465b7ab0604c2694d;
    uint256 constant negDelta_6 = 0x0000000000000000000000000000000007d05f0f109664c082679fe4666aa5fe;
    uint256 constant negDelta_7 = 0xca390ad213d672b2f340695352a5ef3a8508d8113b60b79030264dbf7a05c76a;

    uint256 constant IC0_0 = 0x00000000000000000000000000000000135fd3da03ccf5cc367c472f27120531;
    uint256 constant IC0_1 = 0xfb687c20df538ac984a536dca4a32f29638edd3d919fb106966a0e3622aa7935;
    uint256 constant IC0_2 = 0x00000000000000000000000000000000176a9f7fb39926a39ef3c06d63a98b7a;
    uint256 constant IC0_3 = 0x68b0a8c43159cddd01441c9f7bab98f8383be54876540047333fb2b40f18843f;
    uint256 constant IC1_0 = 0x000000000000000000000000000000001170c20ef40cd18280a22194fdcac7ce;
    uint256 constant IC1_1 = 0x4dcf6c3f2168a8872d4905eb33bb8dc7397221027948c188fa0ebfc1fd06476c;
    uint256 constant IC1_2 = 0x00000000000000000000000000000000150bc24c2aa1a7743f64f8e86abd3eee;
    uint256 constant IC1_3 = 0xc89d994bfdd7205e57896c6a4bdd4aceb986107fe9e16d59bb6d4f3358d2905c;
    uint256 constant IC2_0 = 0x0000000000000000000000000000000001728c0530b3419b18af217ea5a0f1da;
    uint256 constant IC2_1 = 0x00c00d9f36d80f05694302c87596e39293fe6919b101f1a4b003872967ad9f2b;
    uint256 constant IC2_2 = 0x000000000000000000000000000000001159d097bb2cc6a0f17e580e4f60d36f;
    uint256 constant IC2_3 = 0x877cf78e5e8262d3e9342b9c0043d69aa6071bf901fc00df9ef5ec4a2f5f146f;
    uint256 constant IC3_0 = 0x0000000000000000000000000000000008b5ad5235ce8119f7b8f488d07e0cb2;
    uint256 constant IC3_1 = 0xccbbe084b077dffe461360e439f1066bd8cc2b67986a0760b628aee9746170e2;
    uint256 constant IC3_2 = 0x0000000000000000000000000000000007d9f4c5cdae43ecc1239d04c194c89c;
    uint256 constant IC3_3 = 0x830246a38021343d376bc20033e44f0f3f72e91a7368e1cb0a4f33376f7579f7;
    uint256 constant IC4_0 = 0x000000000000000000000000000000000313a8a6b7b954072270b3c14bb6c337;
    uint256 constant IC4_1 = 0x2a7e5c86e7416f934dd7f2468767d3972da84aa11ed277132b39aa9d288a7661;
    uint256 constant IC4_2 = 0x000000000000000000000000000000000d5826139b0c8f8e5e00f1ba2d376d38;
    uint256 constant IC4_3 = 0x8f734138af83c1fd47d092f4bb34288cd2def1cb25986b304f18156fe2680ab5;
    uint256 constant IC5_0 = 0x00000000000000000000000000000000175159fdbdfd27bcfc1040a166b98d0f;
    uint256 constant IC5_1 = 0x687069cb36151d3ed1efb8467843fb915793efbf6c3fa67a64230793526343e1;
    uint256 constant IC5_2 = 0x000000000000000000000000000000000fd659f0082a66fde9e9c03637cb01a8;
    uint256 constant IC5_3 = 0x7a749c45a168dd12ffcf9242b7f89a070c246337e3f75a91d354d048ec52ca26;
    uint256 constant IC6_0 = 0x0000000000000000000000000000000004bcb66de79db5c6fad9a88fb62d8af3;
    uint256 constant IC6_1 = 0x17a5be55b736c3937d6b42df6dc0730892b8252d8c67c06030a18f9b999eb5cc;
    uint256 constant IC6_2 = 0x0000000000000000000000000000000014e68c4d3be4b3208b700896ca7df433;
    uint256 constant IC6_3 = 0x0cf00a6537af772e988c6450aaa62a36c8690cf44fa36aa9848e350a08009240;
    uint256 constant IC7_0 = 0x0000000000000000000000000000000010d9771f2d87cc142c0a5237ee76ff0b;
    uint256 constant IC7_1 = 0xcf28eded4e96524d38092b7f3328dde9a566f8addb2e0a3bc249ecca8ba54cbe;
    uint256 constant IC7_2 = 0x0000000000000000000000000000000005eab84b4ce16b97c5d0696afc090b16;
    uint256 constant IC7_3 = 0x1826fba4d8cc3938158ddfa6d5cc0f91af99f66e01553248fee810bde1f26eff;
    uint256 constant IC8_0 = 0x00000000000000000000000000000000041bb5534b84ea59388b86604c434fe4;
    uint256 constant IC8_1 = 0xbce8378bea7864d6a5acfa8106ded413976f5d899f95abf9ce98a1a1c1c9e5e8;
    uint256 constant IC8_2 = 0x000000000000000000000000000000001638761db2390574a3f4df5248a89ef3;
    uint256 constant IC8_3 = 0x04b4bf2c69b28a5c5f54286e5c554be9785e66135ccaf8a56f78277f09631577;

    // Memory data
    uint32 constant pPairing = 0;       // 4 pairs (G1, G2): 4 * 384 bytes
    uint32 constant pMsm = 1536;        // Buffer to compute vk_x: 1280 bytes

    uint32 constant pLastMem = 2816;

    function verifyProof(uint256[4] calldata _pA, uint256[8] calldata _pB, uint256[4] calldata _pC, uint256[8] calldata _pubSignals) external view returns (bool) {
        assembly {
            function checkField(v) {
                if iszero(lt(v, r)) {
                    mstore(0, 0)
                    return(0, 0x20)
                }
            }

            // Calls a precompiled contract that must return outLen bytes.
            // The points received are validated by the precompiled contracts: the call
            // fails if a coordinate is not in the base field or a point is not in the curve.
            // G1MSM and PAIRING_CHECK also fail if a point is not in the right subgroup.
            // The length of the returned data is checked because, in a chain without these
            // precompiled contracts, the call succeeds and returns nothing.
            function callPrecompile(addr, pIn, inLen, pOut, outLen) {
                let success := staticcall(sub(gas(), 2000), addr, pIn, inLen, pOut, outLen)

                if iszero(and(success, eq(returndatasize(), outLen))) {
                    mstore(0, 0)
                    return(0, 0x20)
                }
            }

            function checkPairing(pA, pB, pC, pubSignals, pMem) -> isOk {
                let _pPairing := add(pMem, pPairing)
                let _pVk := add(_pPairing, 768)

                // Compute the linear combination vk_x = IC0 + sum(pubSignals[i] * IC[i+1])
                let _pMsm := add(pMem, pMsm)

                mstore(add(_pMsm, 0), IC1_0)
                mstore(add(_pMsm, 32), IC1_1)
                mstore(add(_pMsm, 64), IC1_2)
                mstore(add(_pMsm, 96), IC1_3)
                mstore(add(_pMsm, 128), calldataload(add(pubSignals, 0)))

                mstore(add(_pMsm, 160), IC2_0)
                mstore(add(_pMsm, 192), IC2_1)
                mstore(add(_pMsm, 224), IC2_2)
                mstore(add(_pMsm, 256), IC2_3)
                mstore(add(_pMsm, 288), calldataload(add(pubSignals, 32)))

                mstore(add(_pMsm, 320), IC3_0)
                mstore(add(_pMsm, 352), IC3_1)
                mstore(add(_pMsm, 384), IC3_2)
                mstore(add(_pMsm, 416), IC3_3)
                mstore(add(_pMsm, 448), calldataload(add(pubSignals, 64)))

                mstore(add(_pMsm, 480), IC4_0)
                mstore(add(_pMsm, 512), IC4_1)
                mstore(add(_pMsm, 544), IC4_2)
                mstore(add(_pMsm, 576), IC4_3)
                mstore(add(_pMsm, 608), calldataload(add(pubSignals, 96)))

                mstore(add(_pMsm, 640), IC5_0)
                mstore(add(_pMsm, 672), IC5_1)
                mstore(add(_pMsm, 704), IC5_2)
                mstore(add(_pMsm, 736), IC5_3)
                mstore(add(_pMsm, 768), calldataload(add(pubSignals, 128)))

                mstore(add(_pMsm, 800), IC6_0)
                mstore(add(_pMsm, 832), IC6_1)
                mstore(add(_pMsm, 864), IC6_2)
                mstore(add(_pMsm, 896), IC6_3)
                mstore(add(_pMsm, 928), calldataload(add(pubSignals, 160)))

                mstore(add(_pMsm, 960), IC7_0)
                mstore(add(_pMsm, 992), IC7_1)
                mstore(add(_pMsm, 1024), IC7_2)
                mstore(add(_pMsm, 1056), IC7_3)
                mstore(add(_pMsm, 1088), calldataload(add(pubSignals, 192)))

                mstore(add(_pMsm, 1120), IC8_0)
                mstore(add(_pMsm, 1152), IC8_1)
                mstore(add(_pMsm, 1184), IC8_2)
                mstore(add(_pMsm, 1216), IC8_3)
                mstore(add(_pMsm, 1248), calldataload(add(pubSignals, 224)))

                callPrecompile(BLS12_G1MSM, _pMsm, 1280, _pMsm, 128)

                mstore(add(_pMsm, 128), IC0_0)
                mstore(add(_pMsm, 160), IC0_1)
                mstore(add(_pMsm, 192), IC0_2)
                mstore(add(_pMsm, 224), IC0_3)

                callPrecompile(BLS12_G1ADD, _pMsm, 256, _pVk, 128)

                // A
                calldatacopy(_pPairing, pA, 128)

                // B
                calldatacopy(add(_pPairing, 128), pB, 256)

                // alpha1
                mstore(add(_pPairing, 384), alpha_0)
                mstore(add(_pPairing, 416), alpha_1)
                mstore(add(_pPairing, 448), alpha_2)
                mstore(add(_pPairing, 480), alpha_3)

                // -beta2
                mstore(add(_pPairing, 512), negBeta_0)
                mstore(add(_pPairing, 544), negBeta_1)
                mstore(add(_pPairing, 576), negBeta_2)
                mstore(add(_pPairing, 608), negBeta_3)
                mstore(add(_pPairing, 640), negBeta_4)
                mstore(add(_pPairing, 672), negBeta_5)
                mstore(add(_pPairing, 704), negBeta_6)
                mstore(add(_pPairing, 736), negBeta_7)

                // vk_x is already at _pPairing + 768

                // -gamma2
                mstore(add(_pPairing, 896), negGamma_0)
                mstore(add(_pPairing, 928), negGamma_1)
                mstore(add(_pPairing, 960), negGamma_2)
                mstore(add(_pPairing, 992), negGamma_3)
                mstore(add(_pPairing, 1024), negGamma_4)
                mstore(add(_pPairing, 1056), negGamma_5)
                mstore(add(_pPairing, 1088), negGamma_6)
                mstore(add(_pPairing, 1120), negGamma_7)

                // C
                calldatacopy(add(_pPairing, 1152), pC, 128)

                // -delta2
                mstore(add(_pPairing, 1280), negDelta_0)
                mstore(add(_pPairing, 1312), negDelta_1)
                mstore(add(_pPairing, 1344), negDelta_2)
                mstore(add(_pPairing, 1376), negDelta_3)
                mstore(add(_pPairing, 1408), negDelta_4)
                mstore(add(_pPairing, 1440), negDelta_5)
                mstore(add(_pPairing, 1472), negDelta_6)
                mstore(add(_pPairing, 1504), negDelta_7)

                callPrecompile(BLS12_PAIRING_CHECK, _pPairing, 1536, _pPairing, 32)

                isOk := eq(mload(_pPairing), 1)
            }

            let pMem := mload(0x40)
            mstore(0x40, add(pMem, pLastMem))

            // Validate that all the public signals ∈ F
            checkField(calldataload(add(_pubSignals, 0)))
            checkField(calldataload(add(_pubSignals, 32)))
            checkField(calldataload(add(_pubSignals, 64)))
            checkField(calldataload(add(_pubSignals, 96)))
            checkField(calldataload(add(_pubSignals, 128)))
            checkField(calldataload(add(_pubSignals, 160)))
            checkField(calldataload(add(_pubSignals, 192)))
            checkField(calldataload(add(_pubSignals, 224)))

            // Validate the proof
            let isValid := checkPairing(_pA, _pB, _pC, _pubSignals, pMem)

            mstore(0, isValid)
            return(0, 0x20)
        }
    }
}
