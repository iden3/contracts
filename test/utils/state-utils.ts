import { ethers } from "ethers";
type Grow<T, A extends Array<T>> = ((x: T, ...xs: A) => void) extends (...a: infer X) => void
  ? X
  : never;

type GrowToSize<T, A extends Array<T>, N extends number> = {
  0: A;
  1: GrowToSize<T, Grow<T, A>, N>;
}[A["length"] extends N ? 0 : 1];

export type FixedArray<T, N extends number> = GrowToSize<T, [], N>;

export type MtpProof = {
  root: number | string;
  existence: boolean;
  siblings: FixedArray<string, 64>;
  index: number | string;
  value: number | string;
  auxExistence: boolean;
  auxIndex: number | string;
  auxValue: number | string;
};

export function genMaxBinaryNumber(digits: number): bigint {
  return BigInt(2) ** BigInt(digits) - BigInt(1);
}

export async function addLeaf(ethers: any, smt: any, i: number, v: number) {
  const { blockNumber } = await smt.add(i, v);
  const root = await smt.getRoot();
  const rootInfo = await smt.getRootInfo(root);
  const { timestamp } = await ethers.provider.getBlock(blockNumber);
  return { timestamp, blockNumber, root, rootInfo };
}

export async function addStateToStateLib(
  ethers: any,
  stateLibWrapper: any,
  id: string | number,
  state: string | number,
  noTimeAndBlock = false,
) {
  const { blockNumber } = noTimeAndBlock
    ? await stateLibWrapper.addGenesisState(id, state)
    : await stateLibWrapper.addState(id, state);
  const { timestamp } = await ethers.provider.getBlock(blockNumber);

  const stateInfoById = await stateLibWrapper.getStateInfoById(id);
  const stateInfoByIdAndState = await stateLibWrapper.getStateInfoByIdAndState(id, state);

  return {
    timestamp,
    blockNumber,
    stateInfoById,
    stateInfoByIdAndState,
  };
}

export async function publishState(
  ethers: any,
  state: any,
  json: { [key: string]: string },
): Promise<{
  oldState: string;
  newState: string;
  id: string;
  blockNumber: number;
  timestamp: number;
}> {
  const {
    inputs: [id, oldState, newState, isOldStateGenesis],
    pi_a,
    pi_b,
    pi_c,
  } = prepareInputs(json);

  const transitStateTx = await state.transitState(
    id,
    oldState,
    newState,
    isOldStateGenesis === "1",
    pi_a,
    pi_b,
    pi_c,
  );

  const { blockNumber } = await transitStateTx.wait();
  const { timestamp } = await ethers.provider.getBlock(transitStateTx.blockNumber);

  return {
    oldState,
    newState,
    id,
    blockNumber,
    timestamp,
  };
}

export async function publishStateWithStubProof(
  ethers: any,
  state: any,
  params: {
    id: string | number | bigint;
    oldState: string | number | bigint;
    newState: string | number | bigint;
    isOldStateGenesis: boolean;
  },
): Promise<{
  id: string | number | bigint;
  oldState: string | number | bigint;
  newState: string | number | bigint;
  blockNumber: number;
  timestamp: number;
}> {
  const transitStateTx = await state.transitState(
    params.id,
    params.oldState,
    params.newState,
    params.isOldStateGenesis,
    ["0", "0"],
    [
      ["0", "0"],
      ["0", "0"],
    ],
    ["0", "0"],
  );

  const { blockNumber } = await transitStateTx.wait();
  const { timestamp } = await ethers.provider.getBlock(transitStateTx.blockNumber);

  return {
    id: params.id,
    oldState: params.oldState,
    newState: params.newState,
    blockNumber,
    timestamp,
  };
}

// Ethereum-based identities transit without a ZK proof, so this works on a State of either curve.
export async function publishEthIdentityState(ethers: any, state: any) {
  const [signer] = await ethers.getSigners();
  const genesisUtils = await ethers.deployContract("GenesisUtilsWrapper");
  const id = await genesisUtils.calcOnchainIdFromAddress(
    await state.getDefaultIdType(),
    signer.address,
  );
  await state.transitStateGeneric(id, 0, 1, true, 1, "0x");
}

// The auth validators expose no getter for their State, so read it from their storage struct,
// where `state` follows a mapping and an array.
export async function getAuthValidatorStateAddress(
  ethers: any,
  validator: any,
  storageLocation: string,
): Promise<string> {
  const slot = BigInt(storageLocation) + 2n;
  const word = await ethers.provider.getStorage(await validator.getAddress(), slot);
  return ethers.getAddress(ethers.dataSlice(word, 12));
}

export function toJson(data) {
  return JSON.stringify(data, (_, v) => (typeof v === "bigint" ? `${v}n` : v)).replace(
    /"(-?\d+)n"/g,
    (_, a) => a,
  );
}
export function prepareInputs(json: any): any {
  const { proof, pub_signals } = json;
  const { pi_a, pi_b, pi_c } = proof;
  const [[p1, p2], [p3, p4]] = pi_b;
  const preparedProof = {
    pi_a: pi_a.slice(0, 2),
    pi_b: [
      [p2, p1],
      [p4, p3],
    ],
    pi_c: pi_c.slice(0, 2),
  };

  return { inputs: pub_signals, ...preparedProof };
}

// snarkjs BLS12-381 proof to EIP-2537 words: each base field element is two words and,
// unlike BN254, the G2 coefficients keep the (c0, c1) order.
export function prepareInputsBls(json: any): any {
  const { proof, pub_signals } = json;
  const { pi_a, pi_b, pi_c } = proof;
  const toWords = (element: string) => {
    const word = ethers.toBeHex(BigInt(element), 64);
    return [ethers.dataSlice(word, 0, 32), ethers.dataSlice(word, 32)];
  };

  return {
    inputs: pub_signals,
    pi_a: pi_a.slice(0, 2).flatMap(toWords),
    pi_b: pi_b.slice(0, 2).flat().flatMap(toWords),
    pi_c: pi_c.slice(0, 2).flatMap(toWords),
  };
}
export interface VerificationInfo {
  inputs: Array<string>;
  pi_a: Array<string>;
  pi_b: Array<Array<string>>;
  pi_c: Array<string>;
}
