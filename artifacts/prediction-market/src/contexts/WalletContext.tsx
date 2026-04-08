import React, { createContext, useContext, useState, useRef, useCallback, useEffect } from "react";
import { hash160, encodeCashAddress, stringify } from "@bitauth/libauth";
import { ADDRESS_PREFIX, IS_CHIPNET } from "@/lib/network";
import { fetchUtxos } from "@/lib/electrum";
import type { ElectrumUtxo } from "@/lib/electrum";
import { buildBetTransaction, computeTxHash } from "@/lib/bch-tx";
import type SignClient from "@walletconnect/sign-client";
import type { SessionTypes } from "@walletconnect/types";

const WALLET_STORAGE_KEY = `cashmarket_wallet_${ADDRESS_PREFIX}`;
const WC_CHAIN = IS_CHIPNET ? "bch:bchtest" : "bch:bitcoincash";
const WC_PROJECT_ID = (import.meta.env.VITE_WALLETCONNECT_PROJECT_ID as string) || "";

export type ConnectMethod = "walletconnect";

function extractWcAddress(session: SessionTypes.Struct, desiredChain: string): string {
  const accounts = session.namespaces?.bch?.accounts ?? [];
  if (!accounts.length) return "";

  // Prefer an account matching the chain we requested (important for wallets that return multiple accounts,
  // or return a mainnet account even when chipnet is requested).
  const preferred = accounts.find((a) => a.startsWith(`${desiredChain}:`)) ?? accounts[0];
  if (!preferred) return "";

  // WC account format: "bch:bchtest:ADDRESS" (3 parts) or "bch:bchtest:bchtest:ADDRESS" (4 parts)
  // ADDRESS may or may not already include the cashaddress prefix (e.g. "bchtest:q...")
  const raw = preferred.split(":").slice(2).join(":");
  // If the extracted part already contains ":" it already has a prefix (e.g. "bchtest:q...")
  return raw.includes(":") ? raw : `${ADDRESS_PREFIX}:${raw}`;
}

function getApprovedWcChain(session: SessionTypes.Struct): string {
  const ns = session.namespaces?.bch;
  const chains = ns?.chains ?? [];
  const accounts = ns?.accounts ?? [];

  // Prefer chipnet chain if available (some wallets may still pair with mainnet in the same session).
  if (IS_CHIPNET) {
    if (chains.includes("bch:bchtest")) return "bch:bchtest";
    const acctChain = accounts.find((a) => a.startsWith("bch:bchtest:"));
    if (acctChain) return "bch:bchtest";
  }

  // Prefer mainnet chain if present.
  if (chains.includes("bch:bitcoincash")) return "bch:bitcoincash";
  const mainAcct = accounts.find((a) => a.startsWith("bch:bitcoincash:"));
  if (mainAcct) return "bch:bitcoincash";

  return chains[0] ?? WC_CHAIN;
}

function normalizeCashaddr(raw: string): string {
  const s = (raw ?? "").trim();
  if (!s) return "";
  return s.includes(":") ? s : `${ADDRESS_PREFIX}:${s}`;
}

function uniqNonEmpty(arr: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const a of arr) {
    const v = (a ?? "").trim();
    if (!v) continue;
    if (seen.has(v)) continue;
    seen.add(v);
    out.push(v);
  }
  return out;
}

async function wcGetUtxos(client: any, session: SessionTypes.Struct, address: string): Promise<ElectrumUtxo[] | null> {
  const chainId = getApprovedWcChain(session);
  try {
    const res = await client.request({
      topic: session.topic,
      chainId,
      request: { method: "bch_getUtxos", params: { address } },
    });

    const list =
      (Array.isArray(res) ? res : null) ??
      (Array.isArray(res?.utxos) ? res.utxos : null) ??
      (Array.isArray(res?.result) ? res.result : null);

    if (!list) return null;

    const mapped: ElectrumUtxo[] = [];
    for (const u of list) {
      const tx_hash = (u?.tx_hash ?? u?.txHash ?? u?.txid ?? u?.txId) as string | undefined;
      const tx_pos = (u?.tx_pos ?? u?.txPos ?? u?.vout ?? u?.index) as number | undefined;
      const value = (u?.value ?? u?.satoshis ?? u?.valueSats ?? u?.amount) as number | undefined;
      if (!tx_hash || typeof tx_pos !== "number" || typeof value !== "number") continue;
      mapped.push({
        tx_hash,
        tx_pos,
        value,
        height: typeof u?.height === "number" ? u.height : 0,
      });
    }

    return mapped;
  } catch {
    return null;
  }
}

async function wcGetAddresses(client: any, session: SessionTypes.Struct): Promise<string[]> {
  const chainId = getApprovedWcChain(session);
  // Wallets vary widely in their response shapes.
  // Support:
  // - string[]
  // - { addresses: string[] }
  // - { result: string[] }
  // - { addresses: { address: string }[] }
  const res = await client.request({
    topic: session.topic,
    chainId,
    request: { method: "bch_getAddresses", params: {} },
  });

  const direct = Array.isArray(res) ? res : null;
  const addrs =
    direct ??
    (Array.isArray(res?.addresses) ? res.addresses : null) ??
    (Array.isArray(res?.result) ? res.result : null) ??
    [];

  const mapped = addrs.map((x: any) => (typeof x === "string" ? x : x?.address)).filter(Boolean);
  return uniqNonEmpty(mapped.map(normalizeCashaddr));
}

async function pickFirstSpendableAddress(candidates: string[]): Promise<string | ""> {
  // Probe addresses until we find one with UTXOs.
  for (const addr of candidates) {
    try {
      const utxos = await fetchUtxos(addr);
      if (utxos.length > 0) return addr;
    } catch {
      // Ignore per-address errors; fetchUtxos already tries multiple servers.
    }
  }
  return "";
}

interface SendBetParams {
  contractAddress: string;
  amountSats: number;
  changeAddress: string;
  userPrompt?: string;
}

interface WalletContextValue {
  address: string | null;
  walletName: string | null;
  walletIcon: string | null;
  isConnected: boolean;
  canSign: boolean;
  connectMethod: ConnectMethod | null;
  // WalletConnect
  wcConnectUri: string | null;
  wcProjectIdMissing: boolean;
  startConnect: (method: ConnectMethod) => void;
  disconnect: () => void;
  sendBetOnChain: (params: SendBetParams) => Promise<string>;
}

const WalletContext = createContext<WalletContextValue>({
  address: null,
  walletName: null,
  walletIcon: null,
  isConnected: false,
  canSign: false,
  connectMethod: null,
  wcConnectUri: null,
  wcProjectIdMissing: false,
  startConnect: () => {},
  disconnect: () => {},
  sendBetOnChain: async () => { throw new Error("Wallet not connected"); },
});

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [address, setAddress] = useState<string | null>(null);
  const [walletName, setWalletName] = useState<string | null>(null);
  const [walletIcon, setWalletIcon] = useState<string | null>(null);
  const [connectMethod, setConnectMethod] = useState<ConnectMethod | null>(null);
  const [canSign, setCanSign] = useState(false);
  // WalletConnect state
  const [wcConnectUri, setWcConnectUri] = useState<string | null>(null);
  const [wcProjectIdMissing] = useState(!WC_PROJECT_ID);

  const wcClientRef = useRef<InstanceType<typeof SignClient> | null>(null);
  const wcSessionRef = useRef<SessionTypes.Struct | null>(null);

  const resolveSpendableWcAddress = useCallback(async () => {
    const client = wcClientRef.current as any;
    const session = wcSessionRef.current;
    if (!client || !session) return "";

    // Start with the session-selected address, then append any wallet-provided addresses.
    const approvedChain = getApprovedWcChain(session);
    const sessionAddr = normalizeCashaddr(extractWcAddress(session, approvedChain));
    let wcAddrs: string[] = [];
    try {
      wcAddrs = await wcGetAddresses(client, session);
    } catch {
      wcAddrs = [];
    }

    const candidates = uniqNonEmpty([sessionAddr, ...wcAddrs]);
    const spendable = await pickFirstSpendableAddress(candidates);
    if (spendable && spendable !== address) {
      setAddress(spendable);
      try {
        const savedRaw = localStorage.getItem(WALLET_STORAGE_KEY);
        const saved = savedRaw ? JSON.parse(savedRaw) : {};
        localStorage.setItem(WALLET_STORAGE_KEY, JSON.stringify({ ...saved, addr: spendable }));
      } catch {}
    }
    return spendable || sessionAddr;
  }, [address]);

  // Restore saved wallet on mount
  useEffect(() => {
    const saved = localStorage.getItem(WALLET_STORAGE_KEY);
    if (saved) {
      try {
        const { addr, name, icon, method } = JSON.parse(saved);
        if (addr) {
          const normalized = addr.includes(":") ? addr : `${ADDRESS_PREFIX}:${addr}`;
          setAddress(normalized);
        }
        if (name) setWalletName(name);
        if (icon) setWalletIcon(icon);
        if (method) setConnectMethod(method);
      } catch {}
    }
  }, []);

  // Initialize WalletConnect client on mount (restores existing sessions)
  useEffect(() => {
    if (!WC_PROJECT_ID) return;

    let cancelled = false;
    (async () => {
      try {
        const { default: SC } = await import("@walletconnect/sign-client");
        const client = await SC.init({
          projectId: WC_PROJECT_ID,
          metadata: {
            name: "CashMarket",
            description: "BCH Prediction Market on chipnet",
            url: window.location.origin,
            icons: [`${window.location.origin}/icon.png`],
          },
        });

        if (cancelled) return;
        wcClientRef.current = client;

        // Restore existing session.
        // On mobile, the dapp may miss the approval callback if the browser is backgrounded while
        // switching to Paytaca. In that case, the wallet shows "connected" but the dapp has no
        // saved method/address yet. We still restore from the most recent session.
        const savedRaw = localStorage.getItem(WALLET_STORAGE_KEY);
        const savedMethod = savedRaw ? (JSON.parse(savedRaw) as { method?: string }).method : null;
        const sessions = client.session.getAll();
        if (sessions.length > 0 && (savedMethod === "walletconnect" || !savedMethod)) {
          const session = sessions[sessions.length - 1];
          wcSessionRef.current = session;
          const approvedChain = getApprovedWcChain(session);
          const addr = extractWcAddress(session, approvedChain);
          if (addr) {
            const name = session.peer?.metadata?.name ?? "BCH Wallet";
            const icon = session.peer?.metadata?.icons?.[0] ?? null;
            setAddress(addr);
            setWalletName(name);
            setWalletIcon(icon);
            setConnectMethod("walletconnect");
            setCanSign(true);

            try {
              localStorage.setItem(
                WALLET_STORAGE_KEY,
                JSON.stringify({ addr, name, icon, method: "walletconnect" }),
              );
            } catch {}

            // HD wallets (e.g. Paytaca) may return an address that isn't the funded one.
            // Resolve to the first spendable address so UTXO fetching and server-side wallet address match.
            setTimeout(() => {
              // eslint-disable-next-line @typescript-eslint/no-floating-promises
              resolveSpendableWcAddress();
            }, 0);
          }
        }

        // Listen for session deletion
        client.on("session_delete", () => {
          if (wcSessionRef.current) {
            wcSessionRef.current = null;
            const saved = localStorage.getItem(WALLET_STORAGE_KEY);
            try {
              const { method } = saved ? JSON.parse(saved) : {};
              if (method === "walletconnect") clearWallet();
            } catch {}
          }
        });
      } catch (err) {
        console.error("[WalletConnect] Init error:", err);
      }
    })();

    return () => { cancelled = true; };
  }, []);

  const clearWallet = useCallback(() => {
    setAddress(null);
    setWalletName(null);
    setWalletIcon(null);
    setConnectMethod(null);
    setCanSign(false);
    localStorage.removeItem(WALLET_STORAGE_KEY);
  }, []);

  const startWalletConnect = useCallback(async () => {
    if (!WC_PROJECT_ID) return;

    try {
      let client = wcClientRef.current;
      if (!client) {
        const { default: SC } = await import("@walletconnect/sign-client");
        client = await SC.init({
          projectId: WC_PROJECT_ID,
          metadata: {
            name: "CashMarket",
            description: "BCH Prediction Market on chipnet",
            url: window.location.origin,
            icons: [`${window.location.origin}/icon.png`],
          },
        });
        wcClientRef.current = client;
      }

      const { uri, approval } = await client.connect({
        requiredNamespaces: {
          bch: {
            chains: [IS_CHIPNET ? "bch:bchtest" : "bch:bitcoincash"],
            // Keep required scope minimal for maximum compatibility.
            methods: ["bch_getAddresses"],
            events: ["addressesChanged"],
          },
        },
        optionalNamespaces: {
          bch: {
            chains: IS_CHIPNET ? ["bch:bchtest", "bch:bitcoincash"] : ["bch:bitcoincash"],
            methods: ["bch_getAddresses", "bch_signTransaction", "bch_signMessage"],
            events: ["addressesChanged"],
          },
        },
      });

      if (uri) setWcConnectUri(uri);

      const session = await approval();
      wcSessionRef.current = session;

      if (IS_CHIPNET) {
        const sessionChains = session.namespaces?.bch?.chains ?? [];
        const sessionAccounts = session.namespaces?.bch?.accounts ?? [];
        const hasChipnet =
          sessionChains.includes("bch:bchtest") ||
          sessionAccounts.some((a) => a.startsWith("bch:bchtest:"));
        if (!hasChipnet) {
          // Avoid confusing follow-on errors like "No UTXOs found" due to querying chipnet with a mainnet address.
          throw new Error("This wallet does not support chipnet via WalletConnect. Switch the wallet network to chipnet (bchtest) or use a wallet that supports chipnet (e.g. Cashonize). ");
        }
      }

      const approvedChain = getApprovedWcChain(session);
      const addr = extractWcAddress(session, approvedChain);
      const name = session.peer?.metadata?.name ?? "BCH Wallet";
      const icon = session.peer?.metadata?.icons?.[0] ?? null;

      setAddress(addr || null);
      setWalletName(name);
      setWalletIcon(icon);
      setWcConnectUri(null);
      setConnectMethod("walletconnect");
      setCanSign(true);

      localStorage.setItem(WALLET_STORAGE_KEY, JSON.stringify({ addr, name, icon, method: "walletconnect" }));

      // Prefer a spendable HD address when available (Paytaca, etc.).
      // eslint-disable-next-line @typescript-eslint/no-floating-promises
      resolveSpendableWcAddress();
    } catch (err) {
      console.error("[WalletConnect] Connect error:", err);
      setWcConnectUri(null);
      throw err;
    }
  }, [resolveSpendableWcAddress]);

  const startConnect = useCallback((method: ConnectMethod) => {
    startWalletConnect().catch(console.error);
  }, [startWalletConnect]);

  const disconnect = useCallback(async () => {
    if (connectMethod === "walletconnect" && wcClientRef.current && wcSessionRef.current) {
      try {
        await wcClientRef.current.disconnect({
          topic: wcSessionRef.current.topic,
          reason: { code: 6000, message: "User disconnected" },
        });
      } catch {}
      wcSessionRef.current = null;
    }
    setWcConnectUri(null);
    clearWallet();
  }, [connectMethod, clearWallet]);

  const sendBetOnChain = useCallback(async (params: SendBetParams): Promise<string> => {
    const { contractAddress, amountSats, changeAddress, userPrompt } = params;
    const effectiveChangeAddress =
      connectMethod === "walletconnect" ? (await resolveSpendableWcAddress()) || changeAddress : changeAddress;
    let utxos = await fetchUtxos(effectiveChangeAddress);
    const { tx, sourceOutputs, inputPaths } = buildBetTransaction({
      utxos, contractAddress, amountSats, changeAddress: effectiveChangeAddress,
    });

    if (connectMethod === "walletconnect") {
      const client = wcClientRef.current;
      const session = wcSessionRef.current;
      if (!client || !session) {
        throw new Error("WalletConnect session expired. Please reconnect your wallet.");
      }

      // Prefer wallet-provided UTXOs when available (some wallets have more accurate HD/account context than Electrum).
      const wcUtxos = await wcGetUtxos(client as any, session, effectiveChangeAddress);
      if (wcUtxos && wcUtxos.length > 0) {
        utxos = wcUtxos;
      }

      const built = buildBetTransaction({
        utxos,
        contractAddress,
        amountSats,
        changeAddress: effectiveChangeAddress,
      });

      const wcTx = built.tx;
      const wcSourceOutputs = built.sourceOutputs;

      // Build the WalletConnect transaction object per the wc2-bch-bcr spec:
      // https://github.com/mainnet-pat/wc2-bch-bcr
      // - transaction: libauth TransactionCommon object (NOT hex)
      // - sourceOutputs: full Input+Output fields (unlockingBytecode, sequenceNumber required)
      // - Serialize with JSON.parse(stringify(...)) so Uint8Array/BigInt survive the JSON boundary
      const wcTransactionObj = {
        transaction: wcTx,
        sourceOutputs: wcSourceOutputs.map((so) => ({
          outpointTransactionHash: so.outpointTransactionHash,
          outpointIndex: so.outpointIndex,
          unlockingBytecode: so.unlockingBytecode,
          sequenceNumber: so.sequenceNumber,
          lockingBytecode: so.lockingBytecode,
          valueSatoshis: so.valueSatoshis,
        })),
        broadcast: true,
        userPrompt: userPrompt ?? `Trade ${amountSats} sats on CashMarket`,
      };

      const result = await client.request({
        topic: session.topic,
        chainId: getApprovedWcChain(session),
        request: {
          method: "bch_signTransaction",
          params: JSON.parse(stringify(wcTransactionObj)),
        },
      });

      if ((result as any)?.signedTransactionHash) return (result as any).signedTransactionHash;
      if ((result as any)?.signedTransaction) return computeTxHash((result as any).signedTransaction);
      throw new Error("Wallet returned no transaction hash");
    }

    throw new Error("Wallet not connected");
  }, [connectMethod, resolveSpendableWcAddress]);

  return (
    <WalletContext.Provider
      value={{
        address,
        walletName,
        walletIcon,
        isConnected: !!connectMethod && canSign,
        canSign,
        connectMethod,
        wcConnectUri,
        wcProjectIdMissing,
        startConnect,
        disconnect,
        sendBetOnChain,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export const useWallet = () => useContext(WalletContext);
