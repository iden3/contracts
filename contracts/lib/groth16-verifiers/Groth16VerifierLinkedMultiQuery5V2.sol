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
contract Groth16VerifierLinkedMultiQuery5V2 {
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
    uint256 constant negDelta_0 = 0x000000000000000000000000000000001637f56818dc33e49e696391a3a5a89e;
    uint256 constant negDelta_1 = 0x06eee5ee4085f4c940355cea4ec27f08609f8b323690361f79acdb8b8f8ad571;
    uint256 constant negDelta_2 = 0x0000000000000000000000000000000019f4efe9f8e8a869b15e9cacf0e756be;
    uint256 constant negDelta_3 = 0x8f64f2d4a04adfc4b2b37f1a829ff9daf43a022f3d3e0211af694b6eda25cbab;
    uint256 constant negDelta_4 = 0x000000000000000000000000000000000423537d11b57736060441cdd2928b06;
    uint256 constant negDelta_5 = 0x77f97d12c276768de593b6e1a54dc3a4be8cd6e769ce022f7ebf8f84116e63f9;
    uint256 constant negDelta_6 = 0x000000000000000000000000000000000055d955f834d7c33d091cd19e1a3922;
    uint256 constant negDelta_7 = 0x6cc64aa997517ee9ffe4b72fca8695f506495bf50f383d5c587b795fdd420a91;

    uint256 constant IC0_0 = 0x0000000000000000000000000000000009903687e864ced90454819b57a488e4;
    uint256 constant IC0_1 = 0x3da91eaf4e624c5e6c5b84ad4df2b47184ee6d56d4abead059d75ae1c28c3e26;
    uint256 constant IC0_2 = 0x000000000000000000000000000000000df55bc01e3f276d5ef45045c5f9f7b3;
    uint256 constant IC0_3 = 0xf32372d1230575ec10dfead025ced87c503685b298c2485c303ec55f52da1a1a;
    uint256 constant IC1_0 = 0x00000000000000000000000000000000187181af084e02878dee4b380ff7e1c4;
    uint256 constant IC1_1 = 0x4ec41fe6104411fefb148227875ef8e4ac48dc927d741e7b87f61e50dd766660;
    uint256 constant IC1_2 = 0x000000000000000000000000000000000149895eaf4f9e40b0b09a4b0d9ce7aa;
    uint256 constant IC1_3 = 0xa4f3edae0149107f271f81b5c741132ff911a7ac5c7ea5432c99d0a5980fd619;
    uint256 constant IC2_0 = 0x0000000000000000000000000000000015eced4dce7a2445048274ce00ee2ef9;
    uint256 constant IC2_1 = 0xd960fdeb647b07a6fb7cb947213932d0ee1e718f3946a2dfaa9bf2d15b65ed51;
    uint256 constant IC2_2 = 0x000000000000000000000000000000000fd02630c0cd3d2f537ebd419d959b98;
    uint256 constant IC2_3 = 0x1559549a84486176c703109829856b4b9c0bf3ca69e18e206c77122bdc601198;
    uint256 constant IC3_0 = 0x000000000000000000000000000000001445b9d44051a0643e4021893e8b7031;
    uint256 constant IC3_1 = 0x920ddb1a549ca4c424f9dfbc693f1ae72fb178ab88d1e41e7e140d683033e6b0;
    uint256 constant IC3_2 = 0x000000000000000000000000000000000ce3c42de2b5ddb8dbaab0a2fb5e8547;
    uint256 constant IC3_3 = 0x8aa481fecdcc4a062b4cca8c3cfcbfa0cbe16d4d2e129292f0286c6069e1e108;
    uint256 constant IC4_0 = 0x00000000000000000000000000000000138631a4402f2bfe5345bc3c00865e31;
    uint256 constant IC4_1 = 0xea053e4dd937f80f08c3e8b929bf63858623faba10a1cce867f169b72d42300d;
    uint256 constant IC4_2 = 0x000000000000000000000000000000000a2ee04a48d8c9fa3f421719f67b4864;
    uint256 constant IC4_3 = 0x779b1cc2a167c73ae4f500e168c791b49e4501e2ddcfd2e28cd14fea2d7f46bb;
    uint256 constant IC5_0 = 0x000000000000000000000000000000000405e46fe8e52f8b25729ac11ac6a4a7;
    uint256 constant IC5_1 = 0x50fa767434cd89c128c6203f562f77535add8bbbf47422ce9187dfcb7a706468;
    uint256 constant IC5_2 = 0x00000000000000000000000000000000036a8f195b0c962f2238cfd8ee5fa468;
    uint256 constant IC5_3 = 0xbec9dd0b8bf0a8b6341d987d0ff0398ba86e1e4755d95051a002920152f31f6d;
    uint256 constant IC6_0 = 0x0000000000000000000000000000000016ca66787639f8e020e26b036db0456b;
    uint256 constant IC6_1 = 0xb96b239a841e54a20cd54fd754848be016da230a7d8ec0e53c8ecfe68c4e71c8;
    uint256 constant IC6_2 = 0x00000000000000000000000000000000049542940f06a76a97d28077bfd3790e;
    uint256 constant IC6_3 = 0xbde13c5b797dedf1da0a54ba8c598d644b2b8c6dd6839b2bad2be95a35913f67;
    uint256 constant IC7_0 = 0x000000000000000000000000000000000949a9c79858d9fbda88e91b11ab044c;
    uint256 constant IC7_1 = 0xfc9e19622e62bee7476a55018a2806b6a902267afa9004fea41a21340088bf59;
    uint256 constant IC7_2 = 0x0000000000000000000000000000000005be97566448b60ac2c2d2c0a0b36aa2;
    uint256 constant IC7_3 = 0x7b38899f21eb90539bd82566145889e2878097594d8b44336574e114d317b654;
    uint256 constant IC8_0 = 0x000000000000000000000000000000001782b98ebcd3e87127190445dd07a349;
    uint256 constant IC8_1 = 0x2fc3a36f441bf245537fce2feb462a0001295a1ea0bcb4d6a4ed82aa376200cf;
    uint256 constant IC8_2 = 0x000000000000000000000000000000000b88e611f1fcf3d2c0f67ea663724bb5;
    uint256 constant IC8_3 = 0xf852329640674cf0b0691e096aa1a350a5054cb488408e5e311875971e8a3b8e;
    uint256 constant IC9_0 = 0x0000000000000000000000000000000015270093b2bafe6a7697f1909d874bcc;
    uint256 constant IC9_1 = 0x70777083ab4bec9e06b226c42e4d356a092965962a769ebec8cdb6b538cb4856;
    uint256 constant IC9_2 = 0x00000000000000000000000000000000165e210c508cd6cd7a9663661f6257cb;
    uint256 constant IC9_3 = 0x84519c662006ef7dc126de321780e6bd8f577bca81da9b07bcbffb422c0e62b2;
    uint256 constant IC10_0 = 0x0000000000000000000000000000000018d899355c5680008cbf09b5cae1c48a;
    uint256 constant IC10_1 = 0x8d5377a5f30cd4581ac46871d9640e08bf959e871b72895b9056b4a44159922d;
    uint256 constant IC10_2 = 0x000000000000000000000000000000000a2b2a01a5becf81e69efc56a24a1479;
    uint256 constant IC10_3 = 0xf7c4cc750f562af852b3953965370cee15ca697c535e4972fa8da678ae907cd9;
    uint256 constant IC11_0 = 0x000000000000000000000000000000000a62ac54701a5534cbd74e706f6af803;
    uint256 constant IC11_1 = 0x82244acca0d1f5464a4f8b6d4d15c21769cf1843e6dfe6540c753f2f45db4fe9;
    uint256 constant IC11_2 = 0x0000000000000000000000000000000012bdce72f93109018042f4d935f19572;
    uint256 constant IC11_3 = 0x5975e04e070fdddb6510bf68eb191beccb9ec71c56033bcd004fcde9a9c9c829;
    uint256 constant IC12_0 = 0x00000000000000000000000000000000008772c7eba978aa4579e6c2ca30769c;
    uint256 constant IC12_1 = 0xccb04e28c9cf53f8c9d7dac682c4102feec889d5307b15e6bfcfef1b15b62993;
    uint256 constant IC12_2 = 0x0000000000000000000000000000000009191e857d18ecf58caf487433cf6c07;
    uint256 constant IC12_3 = 0x1b020fd85b5c07724f24d61aa5b5e33204bc828e9cea3d9f88b444897422e625;

    // Memory data
    uint32 constant pPairing = 0;       // 4 pairs (G1, G2): 4 * 384 bytes
    uint32 constant pMsm = 1536;        // Buffer to compute vk_x: 1920 bytes

    uint32 constant pLastMem = 3456;

    function verifyProof(uint256[4] calldata _pA, uint256[8] calldata _pB, uint256[4] calldata _pC, uint256[12] calldata _pubSignals) external view returns (bool) {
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

                callPrecompile(BLS12_G1MSM, _pMsm, 1920, _pMsm, 128)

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

            // Validate the proof
            let isValid := checkPairing(_pA, _pB, _pC, _pubSignals, pMem)

            mstore(0, isValid)
            return(0, 0x20)
        }
    }
}
