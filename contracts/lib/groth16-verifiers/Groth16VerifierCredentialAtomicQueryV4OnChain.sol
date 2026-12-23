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
contract Groth16VerifierCredentialAtomicQueryV4OnChain {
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
    uint256 constant negDelta_0 = 0x000000000000000000000000000000000941b9ed2a5284e32c7757e4e440cd05;
    uint256 constant negDelta_1 = 0x2ee8bedc73efcd2401040357de65162215bc3552cb478f6f23a40c265e673b4b;
    uint256 constant negDelta_2 = 0x00000000000000000000000000000000085b63e206a3bd3547348ddb74061649;
    uint256 constant negDelta_3 = 0x7a83b8f83cf8235b5f655c1061ed5e22b854bd6d034ffc96c66796e1376b4b06;
    uint256 constant negDelta_4 = 0x0000000000000000000000000000000007c79cb8bb01280ea3681d66c4eaf683;
    uint256 constant negDelta_5 = 0xd27d596f2c43fb4ec815f820fb55c45f610fbf2d3c336a1aa6f17b4067ede1b9;
    uint256 constant negDelta_6 = 0x000000000000000000000000000000001462900c2b90dea11b25b417dbfadcdf;
    uint256 constant negDelta_7 = 0xe47e85f25f31ababe6216999fcbd0a1aae464b9f0a25604c05fe9d0815d5a9f5;

    uint256 constant IC0_0 = 0x00000000000000000000000000000000002ad40872716d804f2beeb83829b95e;
    uint256 constant IC0_1 = 0xdfe9fb18717263aefa38b0900021b7f3318d272c3c7e57c1182f408b65994967;
    uint256 constant IC0_2 = 0x0000000000000000000000000000000015e670a1584c46fcf3ca59332ec9bbcb;
    uint256 constant IC0_3 = 0xc4081894ab5822d47bde5e0e4ac411c334c39f3cd03e2b431172fbf00a8ee281;
    uint256 constant IC1_0 = 0x00000000000000000000000000000000000cbd3c11f293bb93d62b32abdebd4c;
    uint256 constant IC1_1 = 0x36d1eb15eac6e8f8ecdf85847cdce9058e5b30e539e668f5163b76aefff8c823;
    uint256 constant IC1_2 = 0x000000000000000000000000000000000e457476aec6c1424e1a19d2f2e82df2;
    uint256 constant IC1_3 = 0xca003e2b15d6f864cc60bf91a3bea984c3baa3b0f1fdca5317c0d23d7808f564;
    uint256 constant IC2_0 = 0x0000000000000000000000000000000018530dc16ff34ef982efb35754b95bcf;
    uint256 constant IC2_1 = 0x87513d61f4e262707f20afc315d403535b54f839a46df4802c135541089719da;
    uint256 constant IC2_2 = 0x00000000000000000000000000000000058c1a84f9981b5b21c3dc79f77c4823;
    uint256 constant IC2_3 = 0x67278c034f85a9aee3155710908bb2c428c5f7799e0e982b21f23d510bd095fc;
    uint256 constant IC3_0 = 0x000000000000000000000000000000001339f9e38e5bcd49e2c7440580af9b12;
    uint256 constant IC3_1 = 0x7bb31fdbf99608f5d38aa1d32161c4782cec9220eaaadac4b4f86d414acba946;
    uint256 constant IC3_2 = 0x00000000000000000000000000000000192f4ac123096903219d8ea209ccf748;
    uint256 constant IC3_3 = 0xdff723c0fc6e9cd345c3bf8f91f77f3fc27517440925e24a8444fad5f4a697eb;
    uint256 constant IC4_0 = 0x00000000000000000000000000000000047b2a308d7454341f7d88db5b37cfab;
    uint256 constant IC4_1 = 0x00f57e614c43b642f4702c400845be12b5a1bf696cc9207fe05fe28da507f6fe;
    uint256 constant IC4_2 = 0x000000000000000000000000000000000c44ab43d4a506de1c391a94468b53d6;
    uint256 constant IC4_3 = 0x6b65473464707a0b70098eb38b90b6357b0c95ea2ea5411e0795db96afb86201;
    uint256 constant IC5_0 = 0x000000000000000000000000000000000208cd6c78527c743aac73b65e127b89;
    uint256 constant IC5_1 = 0xda7290b86d4ac21185c8d1f60868eeff7eba7abe0293b74a2b31cf71390ffcca;
    uint256 constant IC5_2 = 0x000000000000000000000000000000000476a4696e71242d500de6f0a7442dc7;
    uint256 constant IC5_3 = 0x0c90084b3757f34ff7273da4ed4c96b01fb1e9ad6a84ced594a08a8d4d485865;
    uint256 constant IC6_0 = 0x00000000000000000000000000000000144a1d273500643c0ab755a39232d9bb;
    uint256 constant IC6_1 = 0x3c66562b4fe1f7f9045881786d0eac651ba68c5e448f4baf09cf20e0896fd552;
    uint256 constant IC6_2 = 0x000000000000000000000000000000000ad0c9cfb57b766dbf0f0da1c6321ef4;
    uint256 constant IC6_3 = 0x6275584d1c970e04ec7c60593c7ec4ecba6e426c9c49e28c1dc13816eb9a2e3a;
    uint256 constant IC7_0 = 0x0000000000000000000000000000000004b496cc4004581e2be2bd62f4c66344;
    uint256 constant IC7_1 = 0x79f9af8787a9830da908150bb05c32c99bd378144a00b848a275c26373fd314f;
    uint256 constant IC7_2 = 0x000000000000000000000000000000000cce0bf48ac9ddff1cc26a0b9f4c2e89;
    uint256 constant IC7_3 = 0x0e8ed7ae6a876248ec6013a5b0cb12a6553981319fea2ce0d77f15c62efda9c0;
    uint256 constant IC8_0 = 0x0000000000000000000000000000000017bfc81b47d4309a8fee651c2c35ee9a;
    uint256 constant IC8_1 = 0xd8d65a56778ec335a4178e97459cf2e0a7e304803486eae3676b69b4491aed86;
    uint256 constant IC8_2 = 0x000000000000000000000000000000000f85349a7ddb6cfec3dcf00739dd6ce0;
    uint256 constant IC8_3 = 0x6365e5a270751cde5c8fa07f74e478d0f9d8d4a6768898d5c8ddd79e1ca9eb64;
    uint256 constant IC9_0 = 0x000000000000000000000000000000000ca5afadbf83d9dbd548e84712a65715;
    uint256 constant IC9_1 = 0xc3477b4087ff46b7172e4dc67a49e1f5b6150b920474aab4a71a1cc1d2607093;
    uint256 constant IC9_2 = 0x0000000000000000000000000000000001c74221930bdb425f4c5193e4bdd5e5;
    uint256 constant IC9_3 = 0x25a1796bd1b9d4ad9599cc30f32b15e9a162ffe8d606f892a510723802dbcf81;
    uint256 constant IC10_0 = 0x0000000000000000000000000000000003ce37ffc9c5aeb9064ab0e443407b86;
    uint256 constant IC10_1 = 0xfceb550514b4d7e0247b5d216789f4a92dc767ca6e693cf0675ed33b49677489;
    uint256 constant IC10_2 = 0x0000000000000000000000000000000018cfa0965eecc00409a1c5c5e1279a30;
    uint256 constant IC10_3 = 0xc5b69cfb6e2056a66aad1b149ea478c24fb85e581d842916cf938982a3595706;
    uint256 constant IC11_0 = 0x00000000000000000000000000000000061bef782e9d0a7b220283ed53b1ea3a;
    uint256 constant IC11_1 = 0xd2c76a3f6f6071fa2be8fc59a3a11132bab096c72bfe6a4806cbf473ddab7068;
    uint256 constant IC11_2 = 0x00000000000000000000000000000000106318fdb5348e663d46cdca82b9e75b;
    uint256 constant IC11_3 = 0x85f1959b05f65df595c83dfad86da89e3968a284571234afa96a0bbc5b9e2f63;
    uint256 constant IC12_0 = 0x000000000000000000000000000000001970bfab2367bd3460f845899aaf0676;
    uint256 constant IC12_1 = 0x3650d0af5028335050e5f97e9e2286a3ce95d0e930245998e36d9e8241949d80;
    uint256 constant IC12_2 = 0x000000000000000000000000000000000223855a4f55d0a084d7ebe139a988c3;
    uint256 constant IC12_3 = 0xc9198134d8a2bad057859ef1326da05a92deaf7b1e74e1b964de5126d4e660b2;
    uint256 constant IC13_0 = 0x0000000000000000000000000000000011acf29a6de2bc162df15e7838d622ad;
    uint256 constant IC13_1 = 0x2d09cb09dfc33e2fd62e36a754bfb3c5e925549425e38d0a67bb8d59f5fb46dc;
    uint256 constant IC13_2 = 0x000000000000000000000000000000000d312f6e14046bd803fbb7a73cf3be4c;
    uint256 constant IC13_3 = 0x804f044cb5d6788abfefb4fd991d3ea2e3d0100137e81e8d8082bb88794add4f;
    uint256 constant IC14_0 = 0x000000000000000000000000000000000bc4b7cd85f0e6a858d541acd1870205;
    uint256 constant IC14_1 = 0x0e2af0c70c8a6202d4d5b5e4745c5d5d10f37f822cf6986a717ba1cf28ad8baf;
    uint256 constant IC14_2 = 0x000000000000000000000000000000001007a58cc2adf6078024bc94a0e879b3;
    uint256 constant IC14_3 = 0x794e31382b4c6b50db03d413aa16a9805b484839742f03fab4de4b53b8aaf152;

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
