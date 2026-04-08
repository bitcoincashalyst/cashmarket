export const BCH_NETWORK = (import.meta.env.VITE_BCH_NETWORK as string) ?? "mainnet";
export const IS_CHIPNET = BCH_NETWORK === "chipnet";

export const ADDRESS_PREFIX = IS_CHIPNET ? "bchtest" : "bitcoincash";

export const EXPLORER_BASE = IS_CHIPNET
  ? "https://chipnet.imaginary.cash/tx"
  : "https://blockchair.com/bitcoin-cash/transaction";

export const NETWORK_LABEL = IS_CHIPNET ? "Chipnet" : "Mainnet";
export const NETWORK_COLOR = IS_CHIPNET ? "text-yellow-400" : "text-primary";
