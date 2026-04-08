/**
 * Per-market BCH address derivation.
 *
 * Every market gets its own unique P2PKH address derived deterministically from:
 *   privateKey = SHA-256( ADMIN_SECRET_bytes || marketId_uint32_bigendian )
 *
 * This means:
 *  - Each market's funds are on-chain isolated — no shared treasury pot
 *  - Anyone can verify how much BCH is staked per market by querying the address
 *  - The admin can always re-derive the private key for any market using
 *    ADMIN_SECRET + marketId, sweep funds, and pay out winners
 *  - No private keys are stored in the database
 */

import {
  secp256k1,
  hash160,
  encodeCashAddress,
  sha256,
} from "@bitauth/libauth";

function hexToBin(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

/**
 * Derive the 32-byte private key for a specific market.
 * NEVER store this — always re-derive from ADMIN_SECRET + marketId.
 */
export function deriveMarketPrivateKey(adminSecret: string, marketId: number): Uint8Array {
  const secretBytes = hexToBin(adminSecret);
  const idBytes = new Uint8Array(4);
  new DataView(idBytes.buffer).setUint32(0, marketId, false); // big-endian

  const combined = new Uint8Array(secretBytes.length + 4);
  combined.set(secretBytes);
  combined.set(idBytes, secretBytes.length);

  return sha256.hash(combined);
}

/**
 * Generate the unique BCH P2PKH address for a given market.
 * Safe to store in the database — it's just a public address.
 */
export function generateMarketAddress(marketId: number): string {
  const adminSecret = process.env.ADMIN_SECRET;
  if (!adminSecret) {
    throw new Error("ADMIN_SECRET is not set — cannot derive market addresses");
  }

  const network = process.env.BCH_NETWORK === "chipnet" ? "bchtest" : "bitcoincash";
  const privateKey = deriveMarketPrivateKey(adminSecret, marketId);

  const pubkeyResult = secp256k1.derivePublicKeyCompressed(privateKey);
  if (!(pubkeyResult instanceof Uint8Array)) {
    throw new Error(`secp256k1.derivePublicKeyCompressed failed: ${String(pubkeyResult)}`);
  }

  const pkh = hash160(pubkeyResult);
  const result = encodeCashAddress({ prefix: network, type: "p2pkh", payload: pkh });

  // encodeCashAddress returns { address: string } in libauth v3
  if (typeof result === "object" && result !== null && "address" in result) {
    return (result as { address: string }).address;
  }

  // libauth v2 returns the string directly
  if (typeof result === "string") return result;

  throw new Error(`encodeCashAddress returned unexpected value: ${JSON.stringify(result)}`);
}
