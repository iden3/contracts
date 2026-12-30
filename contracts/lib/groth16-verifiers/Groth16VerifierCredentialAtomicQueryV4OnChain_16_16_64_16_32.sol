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
contract Groth16VerifierCredentialAtomicQueryV4OnChain_16_16_64_16_32 {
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
    uint256 constant negDelta_0 = 0x0000000000000000000000000000000005374af4e5dc51e40bbf733ee2b92b70;
    uint256 constant negDelta_1 = 0x4e08c52390102ec261d724b360862cc037ccfca6be7fc35465a5d0946347e6a8;
    uint256 constant negDelta_2 = 0x000000000000000000000000000000000bed6c3c4c919f69b979e16c3e0b024e;
    uint256 constant negDelta_3 = 0xcb5dfc42eae42fc763704351462f178a22d4f8958436a3b73b926da1d70750a6;
    uint256 constant negDelta_4 = 0x0000000000000000000000000000000005849426946a8300d7765e7ebcd3d460;
    uint256 constant negDelta_5 = 0xc323e24140ce05b4cc73f829f75ac93fa23e23e27a3fcecc5e9862e72df5f327;
    uint256 constant negDelta_6 = 0x0000000000000000000000000000000009be7fd0777f8f65e02f929e20a6509e;
    uint256 constant negDelta_7 = 0xa385717cdb7ce1f6e0cd97c5315373ec57138b86cb41cff855260b8cd2c40833;

    uint256 constant IC0_0 = 0x0000000000000000000000000000000012b50057046552354b45b2e723570c1a;
    uint256 constant IC0_1 = 0x3f3d4db3bf12942bfdfa74a9165c925f6fba4502f071bbdf22292ffa28fef66b;
    uint256 constant IC0_2 = 0x000000000000000000000000000000001335b7c364ee9dc2dd8db2f16026891b;
    uint256 constant IC0_3 = 0x7aa9a2ad9dbdd3a5e815a146a3846f5fd9306e3aa4a88a6975a3e75b2a9083cb;
    uint256 constant IC1_0 = 0x0000000000000000000000000000000014288bd9ef7528bef36352439844225b;
    uint256 constant IC1_1 = 0x78994c368fef8014720332d4bd8b660a46f3e61eef9be0d3409e0c8247287af8;
    uint256 constant IC1_2 = 0x00000000000000000000000000000000176c90df55a26ca32ecc0cb1b255fa8f;
    uint256 constant IC1_3 = 0x60c01ec85b19398acd1e31572ae287f23a88a761bfab91352de2311f3cd5f8ec;
    uint256 constant IC2_0 = 0x0000000000000000000000000000000002b8979bbc096e923ea07149be3468cf;
    uint256 constant IC2_1 = 0xf5ce04634375763471f2a36772ebf2161a6c7b50f84414a9da67ecf6b15dc2a0;
    uint256 constant IC2_2 = 0x00000000000000000000000000000000013101a8e645a806be747f48a1a2d323;
    uint256 constant IC2_3 = 0x9e08c390260521cacd89697604f3628dd3dfa1a63e1bf91c4634fa3cc016a486;
    uint256 constant IC3_0 = 0x0000000000000000000000000000000012b99e7a887282b938009ede2d319351;
    uint256 constant IC3_1 = 0x2c890ccef6b8d1574002096c755e120f40e623420abccdcc8a215bd51b2fd3f8;
    uint256 constant IC3_2 = 0x00000000000000000000000000000000096ffa2672fdf40e1110cec04382d31f;
    uint256 constant IC3_3 = 0xc01bf51639b15e57670466380d8e32b9609fbac8a71bbcd80f120b1863b31bb3;
    uint256 constant IC4_0 = 0x0000000000000000000000000000000012b2cfdc93b57197ae27ce756ca0ef99;
    uint256 constant IC4_1 = 0x7d364296bde89f04c5d67cb9f38c21c8b0afdf76e7c5a8364a88f40652a6a917;
    uint256 constant IC4_2 = 0x000000000000000000000000000000000fb0cf5fce34f5f6effdb1236d5e743f;
    uint256 constant IC4_3 = 0x8b1886afdd8c9d1f0ceea4f231f4d3dd975e3360c031f20c1ad2481d04a18f0f;
    uint256 constant IC5_0 = 0x00000000000000000000000000000000111a2673550b519c255e8dc41d99dd81;
    uint256 constant IC5_1 = 0x589e17a1160f73bcccb3f7cd1507ee6e283a04c2715acd361376ec7da270dbcf;
    uint256 constant IC5_2 = 0x00000000000000000000000000000000094cbdbcf60d63320adc7067f096d3f9;
    uint256 constant IC5_3 = 0xbc0cace9f4b7f42a0b495cfcf3e38f39cb2cc280a0e9f729cb4597f1c680aec8;
    uint256 constant IC6_0 = 0x0000000000000000000000000000000001be368defc1ef428dac022c8b29385b;
    uint256 constant IC6_1 = 0xf88d5cf4a573e8ba5fc35ccf88ac822ede6292fa05123472e6c66574e29db597;
    uint256 constant IC6_2 = 0x0000000000000000000000000000000000f9a786d0a8cf332567097fcfd55ff6;
    uint256 constant IC6_3 = 0x56ea0b3e348ef6e373c3b112f97f8ce99f4f52df730d550ba25c3c2fdadb6d4b;
    uint256 constant IC7_0 = 0x0000000000000000000000000000000001acda21197e363d0e98c7d702027db2;
    uint256 constant IC7_1 = 0x6ed046f832e46b78ae3bd958e519c46b6ce0136d24c959473cbb3988e4705573;
    uint256 constant IC7_2 = 0x000000000000000000000000000000000cf4f236ce72e6ef20ad03aa48e02bdb;
    uint256 constant IC7_3 = 0x24da48056193f538b68a9d2957d8fc69371f66bb5318ead0b73a28629aaaa326;
    uint256 constant IC8_0 = 0x0000000000000000000000000000000015191ffbb5f5abdd3524c0ee2264f940;
    uint256 constant IC8_1 = 0x58e0330d8899df2346a814c54ca39b6b1fd8df0c2d4666f6af4978f42eeed9ec;
    uint256 constant IC8_2 = 0x0000000000000000000000000000000018b3aa2acdf5f370411c7d541f9dd911;
    uint256 constant IC8_3 = 0x0b5af5fbc15a0ae9e8602e316a57d3c3d4b1a899d94d57354996f7c2ae45deee;
    uint256 constant IC9_0 = 0x00000000000000000000000000000000172dfd9c1829d264e21d35051b98ccaa;
    uint256 constant IC9_1 = 0xa9d6c123cdcf2975c19de2a61f0207cb738381bc2e1fc4d9f8f7205da11da023;
    uint256 constant IC9_2 = 0x000000000000000000000000000000001071a0139b416257aad25e55392739c7;
    uint256 constant IC9_3 = 0x5e9d0d5b8bd065ebfbcde4fbf51b73de0a581315c539cb09d80843970c7563e5;
    uint256 constant IC10_0 = 0x0000000000000000000000000000000010bc4e7cc8a8a1f5f6cabdf70c47c4fe;
    uint256 constant IC10_1 = 0xd5fdf6f5880143579192d4b35f01aa996e2bde81331101d2f949f21a3a8a00f4;
    uint256 constant IC10_2 = 0x000000000000000000000000000000000439a7c9ccff00d5f7ace422c727d38e;
    uint256 constant IC10_3 = 0x407d366a779aafb21ed35494d32c2a34be7b49047d6407196f9eb8293d9ff1f3;
    uint256 constant IC11_0 = 0x000000000000000000000000000000000d69531c3274daf89cf37cd727c9cbbc;
    uint256 constant IC11_1 = 0x2ffc35d92061ea7b2524e783692677cc8aa6d037c9d24b0c286fa279f9875069;
    uint256 constant IC11_2 = 0x0000000000000000000000000000000005fa86688d8e06518f2c94309a3917e1;
    uint256 constant IC11_3 = 0x9e829fac6d7dcfca6d697272fbe8a766729d8efa3497c591cfc46beb2ff1513d;
    uint256 constant IC12_0 = 0x0000000000000000000000000000000019bf6edf01dfcaeafad911685375c8b9;
    uint256 constant IC12_1 = 0xb17e1a58d4addea434f4c4c82fd1390c7ae8ba8ea6e880dfb99b47fd8ea80635;
    uint256 constant IC12_2 = 0x000000000000000000000000000000000d47740eef28b6391f8db366e948041b;
    uint256 constant IC12_3 = 0xfc5d5d6f1879d1280b0dd90265a6fcc0369ac6ba03d63159e431278da9bf9e95;
    uint256 constant IC13_0 = 0x000000000000000000000000000000000ba3f77076df372c2f413d8da35160cb;
    uint256 constant IC13_1 = 0x84e595b2f5394fe72ae760625609078862577f69969a528f02f5b85a99a310b4;
    uint256 constant IC13_2 = 0x00000000000000000000000000000000020f248c141cac997941b113ce1ba50f;
    uint256 constant IC13_3 = 0x29fc311d078562bc6451301b324174f93f2adae5e9422e80c457d3b27ac92308;
    uint256 constant IC14_0 = 0x00000000000000000000000000000000002bc00f644978614876bb6da40701c8;
    uint256 constant IC14_1 = 0xb4253da5ae795f9889b5967cc63bc28506e86c3a85deaa356f76601bbe5b9b8c;
    uint256 constant IC14_2 = 0x0000000000000000000000000000000016d251450495ced9a546e367d3732c67;
    uint256 constant IC14_3 = 0xc385dd083227f43f715b871c5bcd0f39568f207134809a0984d4ea2b145cff51;

    // Memory data
    uint32 constant pPairing = 0;       // 4 pairs (G1, G2): 4 * 384 bytes
    uint32 constant pMsm = 1536;        // Buffer to compute vk_x: 2240 bytes

    uint32 constant pLastMem = 3776;

    function verifyProof(uint256[4] calldata _pA, uint256[8] calldata _pB, uint256[4] calldata _pC, uint256[14] calldata _pubSignals) external view returns (bool) {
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

                mstore(add(_pMsm, 1280), IC9_0)
                mstore(add(_pMsm, 1312), IC9_1)
                mstore(add(_pMsm, 1344), IC9_2)
                mstore(add(_pMsm, 1376), IC9_3)
                mstore(add(_pMsm, 1408), calldataload(add(pubSignals, 256)))

                mstore(add(_pMsm, 1440), IC10_0)
                mstore(add(_pMsm, 1472), IC10_1)
                mstore(add(_pMsm, 1504), IC10_2)
                mstore(add(_pMsm, 1536), IC10_3)
                mstore(add(_pMsm, 1568), calldataload(add(pubSignals, 288)))

                mstore(add(_pMsm, 1600), IC11_0)
                mstore(add(_pMsm, 1632), IC11_1)
                mstore(add(_pMsm, 1664), IC11_2)
                mstore(add(_pMsm, 1696), IC11_3)
                mstore(add(_pMsm, 1728), calldataload(add(pubSignals, 320)))

                mstore(add(_pMsm, 1760), IC12_0)
                mstore(add(_pMsm, 1792), IC12_1)
                mstore(add(_pMsm, 1824), IC12_2)
                mstore(add(_pMsm, 1856), IC12_3)
                mstore(add(_pMsm, 1888), calldataload(add(pubSignals, 352)))

                mstore(add(_pMsm, 1920), IC13_0)
                mstore(add(_pMsm, 1952), IC13_1)
                mstore(add(_pMsm, 1984), IC13_2)
                mstore(add(_pMsm, 2016), IC13_3)
                mstore(add(_pMsm, 2048), calldataload(add(pubSignals, 384)))

                mstore(add(_pMsm, 2080), IC14_0)
                mstore(add(_pMsm, 2112), IC14_1)
                mstore(add(_pMsm, 2144), IC14_2)
                mstore(add(_pMsm, 2176), IC14_3)
                mstore(add(_pMsm, 2208), calldataload(add(pubSignals, 416)))

                callPrecompile(BLS12_G1MSM, _pMsm, 2240, _pMsm, 128)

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
            checkField(calldataload(add(_pubSignals, 256)))
            checkField(calldataload(add(_pubSignals, 288)))
            checkField(calldataload(add(_pubSignals, 320)))
            checkField(calldataload(add(_pubSignals, 352)))
            checkField(calldataload(add(_pubSignals, 384)))
            checkField(calldataload(add(_pubSignals, 416)))

            // Validate the proof
            let isValid := checkPairing(_pA, _pB, _pC, _pubSignals, pMem)

            mstore(0, isValid)
            return(0, 0x20)
        }
    }
}
