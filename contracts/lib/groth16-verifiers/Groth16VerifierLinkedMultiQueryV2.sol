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
contract Groth16VerifierLinkedMultiQueryV2 {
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
    uint256 constant negDelta_0 = 0x0000000000000000000000000000000002ca8afa0fe1d4eb2a386255ce0cb0f4;
    uint256 constant negDelta_1 = 0x783dc485c5bae84f765fef558592bd1670188f3516006a37d7249f8fa97c51e3;
    uint256 constant negDelta_2 = 0x0000000000000000000000000000000015fa0a8faeaccc327f031dc060ed4040;
    uint256 constant negDelta_3 = 0xff3ff367a1abeaf8f775476a5e8e8157c49dd37bb6e7ed65914236eb5024e236;
    uint256 constant negDelta_4 = 0x00000000000000000000000000000000110c157084bbfacc3f2fd247a6261e24;
    uint256 constant negDelta_5 = 0xaf4773bece2cc52bcce8bf2e1c86bb9ab65ff12d522fc08236d1049f55e20433;
    uint256 constant negDelta_6 = 0x000000000000000000000000000000000a1a1c8fff074ac00f799fc45332dbfb;
    uint256 constant negDelta_7 = 0x219e6e528fc68f1745615ce571327352152f0e691a7c0e0db272fa18599faf7d;

    uint256 constant IC0_0 = 0x00000000000000000000000000000000154cbccf7a2a184e57491ca878438662;
    uint256 constant IC0_1 = 0xb0fb3c207545b1173d8c8f8daab3b12b899d32afb739be66c9ff78d2985a233d;
    uint256 constant IC0_2 = 0x00000000000000000000000000000000001efde947595d5d2d9ca982fb340da2;
    uint256 constant IC0_3 = 0xdd8d5640638013dc6fdc8336550397a6c3a39ccffed4ef9ed0959f89d098e879;
    uint256 constant IC1_0 = 0x0000000000000000000000000000000012a71b4054b29e0e5cde5a47fe7d2656;
    uint256 constant IC1_1 = 0x27957b62343d685a067fd2ec4f76615cfe494fe7582720fa24b8f14dc090b0d8;
    uint256 constant IC1_2 = 0x000000000000000000000000000000000fa71db529421a9ca96dcdaebe0fe13a;
    uint256 constant IC1_3 = 0x31821064342d013b73933c7ac7ed96319001b4d49c561fb052a3fd5f8075eb09;
    uint256 constant IC2_0 = 0x000000000000000000000000000000000a8f5b9f161722cb7f436d15a9dc4619;
    uint256 constant IC2_1 = 0x86c7836cb0d76d1315d82d98b304ced1b66cfd0da0ebfd2e3bba45742cac54fa;
    uint256 constant IC2_2 = 0x00000000000000000000000000000000106e7dc0c92def33e33261d7ce75b92a;
    uint256 constant IC2_3 = 0x12a9453fd051f868e21ccaca90ceeb79c7efd16d9dcb0930657e50a12d01f4cf;
    uint256 constant IC3_0 = 0x00000000000000000000000000000000135501d6db5fcb17c92e4f62db7bc5b7;
    uint256 constant IC3_1 = 0x50cd4ffdd72c3be49a00c715e41f5372abcec0131999c0b9c2b0f16b0d6e6bdd;
    uint256 constant IC3_2 = 0x0000000000000000000000000000000001e349fe56466f6ebabfddc2d50ab138;
    uint256 constant IC3_3 = 0x0878e5ab11de4e113925af1a0d168ff43408a3bb5906b49af30904abd892b13c;
    uint256 constant IC4_0 = 0x00000000000000000000000000000000072f87ed3282ee720494008b9dcb6774;
    uint256 constant IC4_1 = 0x109b3221e7c848f02e913da8fc3107148d6abc856de02088b9eab5d548eab306;
    uint256 constant IC4_2 = 0x000000000000000000000000000000000b3098c224b23157e5a3c65f08de3755;
    uint256 constant IC4_3 = 0x32334eaa5d1e07ac5527b8d154491c802dd6367c9cbdb02712c1349c8bd3e42c;
    uint256 constant IC5_0 = 0x000000000000000000000000000000001451997d0cab31213b9cbe3af3a05066;
    uint256 constant IC5_1 = 0x8e1a80119f63940b41771424a5ac6ab95d05bde5bf07240879575ac1e92aa23d;
    uint256 constant IC5_2 = 0x000000000000000000000000000000000619d713122dedfd331048d5c535f110;
    uint256 constant IC5_3 = 0xc7a039d2e44a7874f6366b6dfd3d9915b12e89eb3c79a5389a4c5ae097a8f449;
    uint256 constant IC6_0 = 0x00000000000000000000000000000000053ceaa3383fcf73144c4e4e962ca1fd;
    uint256 constant IC6_1 = 0x5a140dcb09b92b5ec8d8aeaab1655382b5e4b479e646b11c783e61bb1c0b4b85;
    uint256 constant IC6_2 = 0x00000000000000000000000000000000111b0c4251d06e66b1b057225ad3f56a;
    uint256 constant IC6_3 = 0x62c8b0a2a5c57a37062ff4b40de4cd5428e44452a77b9269fd61e4eb35a022ed;
    uint256 constant IC7_0 = 0x000000000000000000000000000000001955ae889c2373a65832ec021067e4f3;
    uint256 constant IC7_1 = 0x7dc2bed643cc3311bc4fed5273d77d0c985a0ecbb4b046619501de79bd7d5cf1;
    uint256 constant IC7_2 = 0x000000000000000000000000000000000a9eee4926464f5a3628ed39bc97901b;
    uint256 constant IC7_3 = 0x787d3b29c8535cb5df9f3936600e9271152b12278d0e449806506aa78bb36580;
    uint256 constant IC8_0 = 0x000000000000000000000000000000000b1a9d9438a881e08a59857819c02786;
    uint256 constant IC8_1 = 0xe49556bd949eec81967455d9c682dfedba004a3683da14dd94a32a0d8e9edc9a;
    uint256 constant IC8_2 = 0x00000000000000000000000000000000108f94a9b1ae48fe33cbdaabae35243e;
    uint256 constant IC8_3 = 0x8792ad78b866046914f449d3ae8dcf053466897bfb25564db333fcdc93c4bd88;
    uint256 constant IC9_0 = 0x000000000000000000000000000000001447a360d8615a1d748f5f40c735f8fe;
    uint256 constant IC9_1 = 0xbf59bec3546c0353d3c463596079564155b6381961b939b4610c29f22d43a22a;
    uint256 constant IC9_2 = 0x000000000000000000000000000000001886433fbe3b49b34dad50bddd864875;
    uint256 constant IC9_3 = 0x90691cc708be37ee745da1369bee098a384cbb200ecb1050d4188cc5c8a14857;
    uint256 constant IC10_0 = 0x0000000000000000000000000000000004bf01c71a68a15ee1997ec0a694be85;
    uint256 constant IC10_1 = 0xa33b6f54c0834281745579fbb1c98546c7ca58349e64d4fb673d99bb56e97c32;
    uint256 constant IC10_2 = 0x00000000000000000000000000000000169c585b5b26a5d8b8e1f7ccc4ce8b3f;
    uint256 constant IC10_3 = 0x1ee91c440cc6cfbb489d32c3a272b3e566f6994a7e017a8155fd7d8771fb4ad5;
    uint256 constant IC11_0 = 0x0000000000000000000000000000000007302a77058ce5d9067f592714ca75cd;
    uint256 constant IC11_1 = 0xb6a999519ae07ac5426bfbebd630591f5ec83cd07ddc529447780b74923a63e4;
    uint256 constant IC11_2 = 0x00000000000000000000000000000000006506cc90ec63c60af06fcdadd7f21d;
    uint256 constant IC11_3 = 0x533e218a7fe401c1a539c8738552eee943954eda3254ed318ce0de7d81a6b7a1;
    uint256 constant IC12_0 = 0x00000000000000000000000000000000001f95751e5158440af432155c0c454e;
    uint256 constant IC12_1 = 0x248da4a606a223befcddf6eec0f3c0e47fc1aec67773af5a3926663bf79cb152;
    uint256 constant IC12_2 = 0x000000000000000000000000000000001000082fb6b8990cec704a801ba929cd;
    uint256 constant IC12_3 = 0x7025cee9048ed167d3a3f1ca18adbfc41c6fca45c255ccda1dde128d4293628c;
    uint256 constant IC13_0 = 0x0000000000000000000000000000000007d0e233e8b9fe8c3e25b73614470f56;
    uint256 constant IC13_1 = 0x7485441d0a338ef99a6a8d564c11363d534b866dd96abcb79096d10ef0705932;
    uint256 constant IC13_2 = 0x0000000000000000000000000000000000bfea77bab4fe855f7017dc343d1623;
    uint256 constant IC13_3 = 0x9546b2f592f03dd86711e508967243f3d543ea3b0241b34812cb04188c0c47df;
    uint256 constant IC14_0 = 0x00000000000000000000000000000000065183ffd0f4491b6afd86b3ab1a4656;
    uint256 constant IC14_1 = 0x544ac3fed73fa92c4dde2b964ed75e1ffa5d3c5b9e74337843f4981c423060cf;
    uint256 constant IC14_2 = 0x000000000000000000000000000000000080424784865b2b814b5ac69ee43cfc;
    uint256 constant IC14_3 = 0x755752168fdca26d11213cb6789fccf63a463cb02ee8c936da508d180a4fcdb6;
    uint256 constant IC15_0 = 0x00000000000000000000000000000000180a7d3d1c99fc2ffcc8ccf5376fc067;
    uint256 constant IC15_1 = 0xcbc8dfa781d97febc518de52e3a86331a61759a1ca35d5435e712087c51aad03;
    uint256 constant IC15_2 = 0x00000000000000000000000000000000136536ec209edd52751524fda36fc1c7;
    uint256 constant IC15_3 = 0x26f2a9a1e42b42be1e1caac8d4e3670db5c594744a7333d2abf96b931b1ff712;
    uint256 constant IC16_0 = 0x0000000000000000000000000000000015a77342a38b0ba5aace4175c523e3aa;
    uint256 constant IC16_1 = 0x9037d23d96e9953614549837fee40e6bf35623a6b8beace8240153280df536de;
    uint256 constant IC16_2 = 0x00000000000000000000000000000000025d7ce1b4731f95b30164a3aaba9d09;
    uint256 constant IC16_3 = 0x6eb60be38f9f05a5d5ba32f1b805cfff134f65079fdf29b053ac1169becfdd23;
    uint256 constant IC17_0 = 0x00000000000000000000000000000000034288ce1a394bac15ab7190e82cb957;
    uint256 constant IC17_1 = 0x321963183dd5f6a17d02265b13ef04bc5bd32d39ab40c7eae6f0148cd99e8c95;
    uint256 constant IC17_2 = 0x0000000000000000000000000000000015708685bab649559f171af01b35a74e;
    uint256 constant IC17_3 = 0x4e72283209d8631125b92760983cefc492862360e1c80589c2241e21bcd98d3e;
    uint256 constant IC18_0 = 0x00000000000000000000000000000000028496b9fa4a9eb009ed5e0dada9d84c;
    uint256 constant IC18_1 = 0xaf7e1a55a4d5c23cc27bc46e29362d71ca92680592aad007229fa6443b5bf4d9;
    uint256 constant IC18_2 = 0x00000000000000000000000000000000117308a5051cdba7d5442f1221119575;
    uint256 constant IC18_3 = 0xae1c8007f1c678dba454ab45118964962e183ef1da2777293bb0a2ccaf2cb6a6;
    uint256 constant IC19_0 = 0x0000000000000000000000000000000013cea7a4859704cc85aadd193f7150ff;
    uint256 constant IC19_1 = 0xfeb38f83833cc12fbc0880dbdc2ce406f9dce4a1a1eeb0fa1df883fb6569c49c;
    uint256 constant IC19_2 = 0x000000000000000000000000000000000caa61fd257d47342897df0387133590;
    uint256 constant IC19_3 = 0xb505966b8f3b827f4e80b252252e6f6420d3ee0ae5cf6e16c881aac65e368ed8;
    uint256 constant IC20_0 = 0x00000000000000000000000000000000097d424c406222fdb0cf8f9243c2ade0;
    uint256 constant IC20_1 = 0x48589b70b8ca2266dfc5cd5e21989a754c383fb13aec39af86958f9703814c4c;
    uint256 constant IC20_2 = 0x00000000000000000000000000000000042eb2af20c5bcbc742ba8e3c675507c;
    uint256 constant IC20_3 = 0x557b04893ab5a0635eaa0c1b47b35d8d3963dfd1d512bb56acd8efc03f60fd26;
    uint256 constant IC21_0 = 0x00000000000000000000000000000000027426dafdf7ebed2b1458dada68b3cf;
    uint256 constant IC21_1 = 0x191fadee06451b13348981d2a8b08bc7d5a6cad8208ed7e98e89c242f775f129;
    uint256 constant IC21_2 = 0x000000000000000000000000000000000375e36ecfcebc69adbebeb3d132e932;
    uint256 constant IC21_3 = 0x5700c969a80ea20f2fb826ae8f379d40ac9898743a8012ab2be773826132ad7d;
    uint256 constant IC22_0 = 0x00000000000000000000000000000000015a3c7dc3eed97bb069ab0228e02932;
    uint256 constant IC22_1 = 0x82f4551cd433d161ce67955730cff8aed9196201cab7fa23e63c65529dec124b;
    uint256 constant IC22_2 = 0x0000000000000000000000000000000007ef782e1327bce7f1d64d2e50e46b0d;
    uint256 constant IC22_3 = 0xa14ca4252737e7e875b537767fcc2920e8ecd9683e58e02471c2ebcfd6ff7480;

    // Memory data
    uint32 constant pPairing = 0;       // 4 pairs (G1, G2): 4 * 384 bytes
    uint32 constant pMsm = 1536;        // Buffer to compute vk_x: 3520 bytes

    uint32 constant pLastMem = 5056;

    function verifyProof(uint256[4] calldata _pA, uint256[8] calldata _pB, uint256[4] calldata _pC, uint256[22] calldata _pubSignals) external view returns (bool) {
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

                mstore(add(_pMsm, 2240), IC15_0)
                mstore(add(_pMsm, 2272), IC15_1)
                mstore(add(_pMsm, 2304), IC15_2)
                mstore(add(_pMsm, 2336), IC15_3)
                mstore(add(_pMsm, 2368), calldataload(add(pubSignals, 448)))

                mstore(add(_pMsm, 2400), IC16_0)
                mstore(add(_pMsm, 2432), IC16_1)
                mstore(add(_pMsm, 2464), IC16_2)
                mstore(add(_pMsm, 2496), IC16_3)
                mstore(add(_pMsm, 2528), calldataload(add(pubSignals, 480)))

                mstore(add(_pMsm, 2560), IC17_0)
                mstore(add(_pMsm, 2592), IC17_1)
                mstore(add(_pMsm, 2624), IC17_2)
                mstore(add(_pMsm, 2656), IC17_3)
                mstore(add(_pMsm, 2688), calldataload(add(pubSignals, 512)))

                mstore(add(_pMsm, 2720), IC18_0)
                mstore(add(_pMsm, 2752), IC18_1)
                mstore(add(_pMsm, 2784), IC18_2)
                mstore(add(_pMsm, 2816), IC18_3)
                mstore(add(_pMsm, 2848), calldataload(add(pubSignals, 544)))

                mstore(add(_pMsm, 2880), IC19_0)
                mstore(add(_pMsm, 2912), IC19_1)
                mstore(add(_pMsm, 2944), IC19_2)
                mstore(add(_pMsm, 2976), IC19_3)
                mstore(add(_pMsm, 3008), calldataload(add(pubSignals, 576)))

                mstore(add(_pMsm, 3040), IC20_0)
                mstore(add(_pMsm, 3072), IC20_1)
                mstore(add(_pMsm, 3104), IC20_2)
                mstore(add(_pMsm, 3136), IC20_3)
                mstore(add(_pMsm, 3168), calldataload(add(pubSignals, 608)))

                mstore(add(_pMsm, 3200), IC21_0)
                mstore(add(_pMsm, 3232), IC21_1)
                mstore(add(_pMsm, 3264), IC21_2)
                mstore(add(_pMsm, 3296), IC21_3)
                mstore(add(_pMsm, 3328), calldataload(add(pubSignals, 640)))

                mstore(add(_pMsm, 3360), IC22_0)
                mstore(add(_pMsm, 3392), IC22_1)
                mstore(add(_pMsm, 3424), IC22_2)
                mstore(add(_pMsm, 3456), IC22_3)
                mstore(add(_pMsm, 3488), calldataload(add(pubSignals, 672)))

                callPrecompile(BLS12_G1MSM, _pMsm, 3520, _pMsm, 128)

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
            checkField(calldataload(add(_pubSignals, 448)))
            checkField(calldataload(add(_pubSignals, 480)))
            checkField(calldataload(add(_pubSignals, 512)))
            checkField(calldataload(add(_pubSignals, 544)))
            checkField(calldataload(add(_pubSignals, 576)))
            checkField(calldataload(add(_pubSignals, 608)))
            checkField(calldataload(add(_pubSignals, 640)))
            checkField(calldataload(add(_pubSignals, 672)))

            // Validate the proof
            let isValid := checkPairing(_pA, _pB, _pC, _pubSignals, pMem)

            mstore(0, isValid)
            return(0, 0x20)
        }
    }
}
