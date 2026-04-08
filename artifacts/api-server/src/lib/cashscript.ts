/**
 * CashScript integration for CashMarket.
 *
 * Each bet is locked in a unique instance of the PredictionBet CashScript contract.
 * The P2SH20 address is derived from:
 *   - bettorPkh:  hash160 of bettor's public key (from their CashAddr)
 *   - adminPkh:   hash160 of this market's admin public key (derived from ADMIN_SECRET + marketId)
 *   - expiresAt:  market expiry unix timestamp
 *   - positionId: DB position ID (ensures uniqueness even for repeat bets)
 *
 * The resulting P2SH20 address (bchtest:p... or bitcoincash:p...) is where the bettor
 * sends their BCH. Funds can only be moved by:
 *   1. Admin executing the payout transaction (adminPayout function)
 *   2. Bettor reclaiming after expiry + 30 days (refund function)
 *
 * No private keys are stored. All cryptographic operations use:
 *   - @bitauth/libauth for key derivation
 *   - cashscript for P2SH20 address derivation from the compiled contract
 */

import {
  secp256k1,
  hash160,
  decodeCashAddress,
  sha256,
} from "@bitauth/libauth";
import { Contract, ElectrumNetworkProvider, Network, TransactionBuilder, SignatureTemplate } from "cashscript";
import artifactJson from "../../contracts/PredictionBet.json" with { type: "json" };

const IS_CHIPNET = process.env.BCH_NETWORK === "chipnet";
const CASHSCRIPT_NETWORK = IS_CHIPNET ? Network.CHIPNET : Network.MAINNET;

// Lazy singleton provider — only connects to the network when a transaction
// needs to be broadcast. Address derivation is purely local computation.
let _provider: ElectrumNetworkProvider | null = null;
function getProvider(): ElectrumNetworkProvider {
  if (!_provider) {
    _provider = new ElectrumNetworkProvider(CASHSCRIPT_NETWORK);
  }
  return _provider;
}

function hexToBin(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

/**
 * Derive the 32-byte admin private key for a specific market.
 * This key controls the adminPayout path in every bet contract for this market.
 * NEVER log or store this — always re-derive from ADMIN_SECRET + marketId.
 */
export function deriveMarketAdminKey(marketId: number): {
  privateKey: Uint8Array;
  publicKey: Uint8Array;
  pkh: Uint8Array;
} {
  const adminSecret = process.env.ADMIN_SECRET;
  if (!adminSecret) {
    throw new Error("ADMIN_SECRET is not set — cannot derive market admin keys");
  }

  const secretBytes = hexToBin(adminSecret);
  const idBytes = new Uint8Array(4);
  new DataView(idBytes.buffer).setUint32(0, marketId, false); // big-endian

  const combined = new Uint8Array(secretBytes.length + 4);
  combined.set(secretBytes);
  combined.set(idBytes, secretBytes.length);

  const privateKey = sha256.hash(combined);

  const pubkeyResult = secp256k1.derivePublicKeyCompressed(privateKey);
  if (!(pubkeyResult instanceof Uint8Array)) {
    throw new Error(`secp256k1 pubkey derivation failed: ${String(pubkeyResult)}`);
  }

  const pkh = hash160(pubkeyResult);
  return { privateKey, publicKey: pubkeyResult, pkh };
}

/**
 * Extract the P2PKH hash (20 bytes) from a BCH CashAddress.
 * Works for both chipnet (bchtest:q...) and mainnet (bitcoincash:q...) addresses.
 */
function cashAddrToPkh(address: string): Uint8Array {
  const normalised = address.includes(":") ? address : `${IS_CHIPNET ? "bchtest" : "bitcoincash"}:${address}`;
  const decoded = decodeCashAddress(normalised);
  if (typeof decoded === "string") {
    throw new Error(`Invalid CashAddress "${address}": ${decoded}`);
  }
  const decodedType = String((decoded as any).type).toLowerCase();
  if (decodedType !== "p2pkh") {
    throw new Error(`Expected a P2PKH address (q...) but got type: ${(decoded as any).type}`);
  }
  return decoded.payload;
}

/**
 * Derive the unique CashScript P2SH20 contract address for a single bet.
 *
 * This address is cryptographically committed to:
 *   - which bettor placed it (bettorPkh)
 *   - which market it belongs to (adminPkh derived from marketId)
 *   - when the market expires (expiresAt)
 *   - which specific bet this is (positionId)
 *
 * The contract guarantees:
 *   - Only the known admin can execute the payout
 *   - If the admin never pays out, the bettor can reclaim after expiry + 30 days
 *   - No other party can ever move the funds
 */
export function getBetContractAddress(params: {
  bettorAddress: string;
  marketId: number;
  expiresAt: Date;
  positionId: number;
}): string {
  const { bettorAddress, marketId, expiresAt, positionId } = params;

  const bettorPkh = cashAddrToPkh(bettorAddress);
  const { pkh: adminPkh } = deriveMarketAdminKey(marketId);

  const contract = new Contract(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    artifactJson as any,
    [bettorPkh, adminPkh, BigInt(Math.floor(expiresAt.getTime() / 1000)), BigInt(positionId)],
    { provider: getProvider() },
  );

  return contract.address;
}

export interface PayoutPosition {
  id: number;
  side: "yes" | "no";
  amountSats: number;
  walletAddress: string;
}

/**
 * Execute the on-chain payout for a resolved market.
 *
 * Sweeps every confirmed bet's CashScript contract UTXO using the market's
 * admin private key (adminPayout path), then distributes:
 *   - 98% of the total pool to winners, proportional to their bet size
 *   - 2% platform fee to the market's admin address
 *
 * Returns the payout transaction ID.
 */
export async function executeMarketPayout(params: {
  marketId: number;
  resolvedOutcome: "yes" | "no";
  expiresAt: Date;
  adminFeeAddress: string;
  positions: PayoutPosition[];
}): Promise<{ txHash: string; payoutCount: number; feeSats: number }> {
  const { marketId, resolvedOutcome, expiresAt, adminFeeAddress, positions } = params;

  if (positions.length === 0) {
    throw new Error("No confirmed positions to pay out");
  }

  const { privateKey, publicKey } = deriveMarketAdminKey(marketId);
  const { pkh: adminPkh } = deriveMarketAdminKey(marketId);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const artifact = artifactJson as any;
  const provider = getProvider();
  const sigTemplate = new SignatureTemplate(privateKey);
  const txBuilder = new TransactionBuilder({ provider });

  let totalInputSats = BigInt(0);
  // Track which positions actually have funded on-chain UTXOs
  const fundedPositions: PayoutPosition[] = [];

  for (const position of positions) {
    const bettorPkh = cashAddrToPkh(position.walletAddress);
    const contract = new Contract(
      artifact,
      [bettorPkh, adminPkh, BigInt(Math.floor(expiresAt.getTime() / 1000)), BigInt(position.id)],
      { provider },
    );

    const utxos = await contract.getUtxos();
    if (utxos.length === 0) continue; // UTXO already spent or never funded

    for (const utxo of utxos) {
      txBuilder.addInput(utxo, contract.unlock.adminPayout(publicKey, sigTemplate));
      totalInputSats += utxo.satoshis;
    }
    fundedPositions.push(position);
  }

  if (totalInputSats === BigInt(0)) {
    throw new Error(
      "No funded contract UTXOs found on-chain — positions may not have been broadcast yet",
    );
  }

  const winningPositions = fundedPositions.filter((p) => p.side === resolvedOutcome);
  const totalWinningSats = winningPositions.reduce((s, p) => s + p.amountSats, 0);

  if (winningPositions.length === 0 || totalWinningSats === 0) {
    throw new Error(
      `No funded winning positions for outcome "${resolvedOutcome}" — cannot distribute`,
    );
  }

  // 2% fee, 98% to winners
  const feeSats = BigInt(Math.floor(Number(totalInputSats) * 0.02));
  const winnerPot = totalInputSats - feeSats;

  let payoutCount = 0;
  for (const winner of winningPositions) {
    const payout = BigInt(
      Math.floor((winner.amountSats / totalWinningSats) * Number(winnerPot)),
    );
    if (payout < 546n) continue; // below BCH dust limit — skip
    txBuilder.addOutput({ to: winner.walletAddress, amount: payout });
    payoutCount++;
  }

  if (feeSats >= 546n) {
    txBuilder.addOutput({ to: adminFeeAddress, amount: feeSats });
  }

  const txDetails = await txBuilder.send();
  return { txHash: txDetails.txid, payoutCount, feeSats: Number(feeSats) };
}

/**
 * Execute an admin-assisted refund sweep for a cancelled market.
 *
 * Sweeps every confirmed bet's CashScript contract UTXO using the market's
 * admin private key (adminPayout path), returning 100% of each bet back to
 * the original bettor. No platform fee is taken.
 *
 * Returns the refund transaction ID and count of bettors refunded.
 */
export async function executeMarketRefund(params: {
  marketId: number;
  expiresAt: Date;
  positions: PayoutPosition[];
}): Promise<{ txHash: string; refundCount: number }> {
  const { marketId, expiresAt, positions } = params;

  if (positions.length === 0) {
    throw new Error("No confirmed positions to refund");
  }

  const { privateKey, publicKey, pkh: adminPkh } = deriveMarketAdminKey(marketId);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const artifact = artifactJson as any;
  const provider = getProvider();
  const sigTemplate = new SignatureTemplate(privateKey);
  const txBuilder = new TransactionBuilder({ provider });

  // Group positions by walletAddress, summing their on-chain UTXOs
  const refundMap = new Map<string, bigint>(); // address → total sats to refund

  for (const position of positions) {
    const bettorPkh = cashAddrToPkh(position.walletAddress);
    const contract = new Contract(
      artifact,
      [bettorPkh, adminPkh, BigInt(Math.floor(expiresAt.getTime() / 1000)), BigInt(position.id)],
      { provider },
    );

    const utxos = await contract.getUtxos();
    if (utxos.length === 0) continue;

    for (const utxo of utxos) {
      txBuilder.addInput(utxo, contract.unlock.adminPayout(publicKey, sigTemplate));
      const prev = refundMap.get(position.walletAddress) ?? BigInt(0);
      refundMap.set(position.walletAddress, prev + utxo.satoshis);
    }
  }

  if (refundMap.size === 0) {
    throw new Error(
      "No funded contract UTXOs found on-chain — positions may not have been broadcast yet",
    );
  }

  let refundCount = 0;
  for (const [address, sats] of refundMap.entries()) {
    if (sats < 546n) continue; // below dust limit — skip
    txBuilder.addOutput({ to: address, amount: sats });
    refundCount++;
  }

  if (refundCount === 0) {
    throw new Error("All refund amounts are below the BCH dust limit (546 sats)");
  }

  const txDetails = await txBuilder.send();
  return { txHash: txDetails.txid, refundCount };
}
