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
contract Groth16VerifierStateTransitionV4 {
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
    uint256 constant negDelta_0 = 0x000000000000000000000000000000000886a84b0030a0ce35ad00643bb191e5;
    uint256 constant negDelta_1 = 0xa10616d3db5a695c4da64707559715c9a398290b1f52c3ae2f8e3f3bd2bc395f;
    uint256 constant negDelta_2 = 0x00000000000000000000000000000000187d172d5196337ef0b529dfeccded4e;
    uint256 constant negDelta_3 = 0xd9c35648d058e567e06d254807c8abe161a627f0d8f5f70b9c7ffeb2d804ae19;
    uint256 constant negDelta_4 = 0x000000000000000000000000000000000185728759f8c7109c24dcd6396f945c;
    uint256 constant negDelta_5 = 0xfdfdf455c8870eb85972be1d8e9a58295762e63ee7e7a99239210571b2b8233f;
    uint256 constant negDelta_6 = 0x00000000000000000000000000000000001c51cf55a18846347e434cf94db613;
    uint256 constant negDelta_7 = 0x97d6007fb5cbb9e4d41da60fb7a1e98ea4dce2eb0f0d5b3eb143d9314ec84d14;

    uint256 constant IC0_0 = 0x00000000000000000000000000000000179bc367520c6b69605e50960d4043b2;
    uint256 constant IC0_1 = 0x22528919c1987676423f606e6a54bdb2cae473ca0d83fe677873bcec9b35f4f6;
    uint256 constant IC0_2 = 0x000000000000000000000000000000000876959032c75e30da856cd972c6f8d0;
    uint256 constant IC0_3 = 0x702a8eb275a6e25000ba19e9b9544556ddae19732f7b81ff3f575e03f7f2c375;
    uint256 constant IC1_0 = 0x000000000000000000000000000000000630a22f1f2272adc0018420aea743e7;
    uint256 constant IC1_1 = 0xa0c22accbcc61fc7ad0779f66527eda98a1e93fa60da8a11a79d432695f1975e;
    uint256 constant IC1_2 = 0x000000000000000000000000000000000ce22ef05fefe6436b2a38e93cc34952;
    uint256 constant IC1_3 = 0x16cb8e09962f0eb32bfe8d9de1e2352e684fa6380e9aeeae4d0b0407a9c2fcf1;
    uint256 constant IC2_0 = 0x0000000000000000000000000000000018330551314227f11def01536f970f50;
    uint256 constant IC2_1 = 0x602e56b80846cc3678b00a7f3e31d3293f525731c47b2147e941c83c5a5f98f2;
    uint256 constant IC2_2 = 0x0000000000000000000000000000000014c352b1716bd731c55df15ff656b55c;
    uint256 constant IC2_3 = 0x48f2f4ccc27febcc07885d074362c308895d84885c11e508f9eaebe31824af11;
    uint256 constant IC3_0 = 0x00000000000000000000000000000000194d74901a4b1786a4c9090dd7324826;
    uint256 constant IC3_1 = 0xbfed7a6417bbc4efca82de55d39241a1d63198ac8f486376502f721397f96c89;
    uint256 constant IC3_2 = 0x000000000000000000000000000000000930b413ddad9de5f8a6fe7b4104ca3d;
    uint256 constant IC3_3 = 0xcb3b14730b0882c870ac31d3a1c2f4f98d28a690e1238614f72b32eb0cdbfd2f;
    uint256 constant IC4_0 = 0x00000000000000000000000000000000159e9d714cdb7f8c54b6dd72a8b979d2;
    uint256 constant IC4_1 = 0xa9c9bc49306826ab6d014fa38656ec0e6f63f9efbfdf5e29739f256b3590c821;
    uint256 constant IC4_2 = 0x0000000000000000000000000000000010ec3e0a41fe5508dc936d4e2198486e;
    uint256 constant IC4_3 = 0x454c0b82c70273d32e0d814da686c0f3fcb1cb123e1591d5c62937b7a8877de9;

    // Memory data
    uint32 constant pPairing = 0;       // 4 pairs (G1, G2): 4 * 384 bytes
    uint32 constant pMsm = 1536;        // Buffer to compute vk_x: 640 bytes

    uint32 constant pLastMem = 2176;

    function verifyProof(uint256[4] calldata _pA, uint256[8] calldata _pB, uint256[4] calldata _pC, uint256[4] calldata _pubSignals) external view returns (bool) {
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

                callPrecompile(BLS12_G1MSM, _pMsm, 640, _pMsm, 128)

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

            // Validate the proof
            let isValid := checkPairing(_pA, _pB, _pC, _pubSignals, pMem)

            mstore(0, isValid)
            return(0, 0x20)
        }
    }
}
