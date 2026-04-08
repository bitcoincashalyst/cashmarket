import {
  cashAddressToLockingBytecode,
  hexToBin,
  binToHex,
  hash256,
} from "@bitauth/libauth";
import { ADDRESS_PREFIX } from "./network";
import type { ElectrumUtxo } from "./electrum";

export interface BetTxResult {
  tx: {
    version: number;
    inputs: {
      outpointTransactionHash: Uint8Array;
      outpointIndex: number;
      unlockingBytecode: Uint8Array;
      sequenceNumber: number;
    }[];
    outputs: {
      lockingBytecode: Uint8Array;
      valueSatoshis: bigint;
    }[];
    locktime: number;
  };
  sourceOutputs: {
    outpointTransactionHash: Uint8Array;
    outpointIndex: number;
    unlockingBytecode: Uint8Array;
    sequenceNumber: number;
    lockingBytecode: Uint8Array;
    valueSatoshis: bigint;
  }[];
  inputPaths: [number, "receive" | "change" | "defi", number][];
  feeSats: number;
  changeSats: number;
}

const DUST_LIMIT = 546;
const FEE_PER_BYTE = 2;
const P2PKH_INPUT_SIZE = 148;
const P2PKH_OUTPUT_SIZE = 34;
const TX_OVERHEAD = 10;

function normalizeAddress(address: string): string {
  return address.includes(":") ? address : `${ADDRESS_PREFIX}:${address}`;
}

function getLockingBytecode(address: string): Uint8Array {
  const result = cashAddressToLockingBytecode(normalizeAddress(address));
  if (typeof result === "string") throw new Error(`Invalid address: ${result}`);
  return result.bytecode;
}

export function buildBetTransaction(params: {
  utxos: ElectrumUtxo[];
  contractAddress: string;
  amountSats: number;
  changeAddress: string;
}): BetTxResult {
  const { utxos, contractAddress, amountSats, changeAddress } = params;

  if (utxos.length === 0) {
    throw new Error("No UTXOs found. Your wallet address has no confirmed BCH.");
  }

  const sortedUtxos = [...utxos].sort((a, b) => b.value - a.value);

  const estimatedFee = (TX_OVERHEAD + P2PKH_INPUT_SIZE + P2PKH_OUTPUT_SIZE * 2) * FEE_PER_BYTE;

  let selected: ElectrumUtxo[] = [];
  let totalInput = 0;
  for (const utxo of sortedUtxos) {
    selected.push(utxo);
    totalInput += utxo.value;
    if (totalInput >= amountSats + estimatedFee) break;
  }

  if (totalInput < amountSats) {
    throw new Error(
      `Insufficient balance: need ${amountSats} sats, wallet has ${totalInput} sats`,
    );
  }

  const feeSats = (TX_OVERHEAD + P2PKH_INPUT_SIZE * selected.length + P2PKH_OUTPUT_SIZE * 2) * FEE_PER_BYTE;
  const changeSats = totalInput - amountSats - feeSats;

  if (changeSats < 0) {
    throw new Error("Not enough BCH to cover the transaction fee");
  }

  const contractLbc = getLockingBytecode(contractAddress);
  const changeLbc = getLockingBytecode(changeAddress);

  const outputs: { lockingBytecode: Uint8Array; valueSatoshis: bigint }[] = [
    { lockingBytecode: contractLbc, valueSatoshis: BigInt(amountSats) },
  ];
  if (changeSats >= DUST_LIMIT) {
    outputs.push({ lockingBytecode: changeLbc, valueSatoshis: BigInt(changeSats) });
  }

  // NOTE: libauth's encodeTransaction reverses outpointTransactionHash bytes when
  // serializing to binary, so we pass the bytes in the same order as Electrum
  // returns them (display/big-endian order, no manual .reverse()).
  const inputs = selected.map((utxo) => ({
    outpointTransactionHash: hexToBin(utxo.tx_hash),
    outpointIndex: utxo.tx_pos,
    unlockingBytecode: new Uint8Array(0),
    sequenceNumber: 0xffffffff,
  }));

  const sourceOutputs = selected.map((utxo) => ({
    outpointTransactionHash: hexToBin(utxo.tx_hash),
    outpointIndex: utxo.tx_pos,
    unlockingBytecode: new Uint8Array(0),
    sequenceNumber: 0xffffffff,
    lockingBytecode: changeLbc,
    valueSatoshis: BigInt(utxo.value),
  }));

  const inputPaths: [number, "receive" | "change" | "defi", number][] = selected.map(
    (_, i) => [i, "receive", 0],
  );

  return {
    tx: { version: 2, inputs, outputs, locktime: 0 },
    sourceOutputs,
    inputPaths,
    feeSats,
    changeSats,
  };
}

export function computeTxHash(signedTxHex: string): string {
  const txBytes = hexToBin(signedTxHex);
  const hashBytes = hash256(txBytes);
  return binToHex(new Uint8Array(hashBytes).reverse());
}
