import { cashAddressToLockingBytecode, sha256, hexToBin, binToHex } from "@bitauth/libauth";
import { IS_CHIPNET, ADDRESS_PREFIX } from "@/lib/network";

export interface ElectrumUtxo {
  tx_hash: string;
  tx_pos: number;
  value: number;
  height: number;
}

const CHIPNET_SERVERS = [
  "wss://chipnet.imaginary.cash:50004",
  "wss://chipnet.bch.ninja:50004",
];

const MAINNET_SERVERS = [
  "wss://fulcrum.imaginary.cash:50004",
  "wss://bch.fulcrum.cash:50004",
];

function addressToScriptHash(address: string): string {
  const normalized = address.includes(":") ? address : `${ADDRESS_PREFIX}:${address}`;
  const result = cashAddressToLockingBytecode(normalized);
  if (typeof result === "string") throw new Error(`Invalid address: ${result}`);
  const reversed = new Uint8Array(sha256.hash(result.bytecode)).reverse();
  return binToHex(reversed);
}

function queryElectrumServer(url: string, scriptHash: string): Promise<ElectrumUtxo[]> {
  return new Promise((resolve, reject) => {
    let ws: WebSocket;
    try {
      ws = new WebSocket(url);
    } catch {
      reject(new Error(`Cannot open connection to ${url}`));
      return;
    }

    const timeoutId = setTimeout(() => {
      ws.close();
      reject(new Error(`Connection to ${url} timed out`));
    }, 10000);

    ws.onopen = () => {
      ws.send(
        JSON.stringify({
          id: 1,
          method: "blockchain.scripthash.listunspent",
          params: [scriptHash],
        }) + "\n",
      );
    };

    ws.onmessage = (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data as string);
        if (data.id === 1) {
          clearTimeout(timeoutId);
          ws.close();
          if (data.error) {
            reject(new Error(String(data.error.message ?? data.error)));
          } else {
            resolve((data.result as ElectrumUtxo[]) ?? []);
          }
        }
      } catch {
        clearTimeout(timeoutId);
        ws.close();
        reject(new Error(`Failed to parse response from ${url}`));
      }
    };

    ws.onerror = () => {
      clearTimeout(timeoutId);
      reject(new Error(`WebSocket error connecting to ${url}`));
    };
  });
}

export async function fetchUtxos(address: string): Promise<ElectrumUtxo[]> {
  const servers = IS_CHIPNET ? CHIPNET_SERVERS : MAINNET_SERVERS;
  const scriptHash = addressToScriptHash(address);

  const errors: string[] = [];
  for (const url of servers) {
    try {
      const utxos = await queryElectrumServer(url, scriptHash);
      return utxos;
    } catch (err) {
      errors.push(`${url}: ${(err as Error).message}`);
    }
  }

  throw new Error(
    `Could not connect to any Electrum server.\n${errors.join("\n")}\n\nMake sure you have chipnet BCH — get some at https://tbch.googol.cash/`,
  );
}
