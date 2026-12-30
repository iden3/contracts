// SPDX-License-Identifier: GPL-3.0
pragma solidity 0.8.27;

library PoseidonBlsUnit1L {
    function poseidon(uint256[1] calldata) public pure returns (uint256) {}
}

library PoseidonBlsUnit2L {
    function poseidon(uint256[2] calldata) public pure returns (uint256) {}
}

library PoseidonBlsUnit3L {
    function poseidon(uint256[3] calldata) public pure returns (uint256) {}
}

library PoseidonBlsUnit4L {
    function poseidon(uint256[4] calldata) public pure returns (uint256) {}
}

library PoseidonBlsUnit5L {
    function poseidon(uint256[5] calldata) public pure returns (uint256) {}
}

library PoseidonBlsUnit6L {
    function poseidon(uint256[6] calldata) public pure returns (uint256) {}
}

library PoseidonBlsFacade {
    function poseidon1(uint256[1] calldata input) public pure returns (uint256) {
        return PoseidonBlsUnit1L.poseidon(input);
    }

    function poseidon2(uint256[2] calldata input) public pure returns (uint256) {
        return PoseidonBlsUnit2L.poseidon(input);
    }

    function poseidon3(uint256[3] calldata input) public pure returns (uint256) {
        return PoseidonBlsUnit3L.poseidon(input);
    }

    function poseidon4(uint256[4] calldata input) public pure returns (uint256) {
        return PoseidonBlsUnit4L.poseidon(input);
    }

    function poseidon5(uint256[5] calldata input) public pure returns (uint256) {
        return PoseidonBlsUnit5L.poseidon(input);
    }

    function poseidon6(uint256[6] calldata input) public pure returns (uint256) {
        return PoseidonBlsUnit6L.poseidon(input);
    }
}
