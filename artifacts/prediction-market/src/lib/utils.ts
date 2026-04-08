import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatSats(sats: number): string {
  if (!sats) return "0 BCH";
  const bch = sats / 100_000_000;
  return `${bch.toFixed(8).replace(/\.?0+$/, "")} BCH`;
}

export function satsToBch(sats: number): number {
  return sats / 100_000_000;
}

export function bchToSats(bch: number): number {
  return Math.round(bch * 100_000_000);
}

export function truncateAddress(addr: string, prefixLen = 8): string {
  if (!addr) return "";
  let clean = addr;
  if (clean.startsWith("bitcoincash:")) clean = clean.slice(12);
  else if (clean.startsWith("bchtest:")) clean = clean.slice(8);
  if (clean.length <= 12) return clean;
  return `${clean.slice(0, prefixLen)}...${clean.slice(-6)}`;
}

export function formatOdds(yesSats: number, noSats: number, yesOddsChange = 0, initialYesOdds = 50): { yes: number; no: number; yesChange: number } {
  const total = yesSats + noSats;
  if (total === 0) return { yes: initialYesOdds, no: 100 - initialYesOdds, yesChange: yesOddsChange };
  const yes = Math.round((yesSats / total) * 100);
  const no = 100 - yes;
  return { yes, no, yesChange: yesOddsChange };
}

export function timeLeft(expiresAt: string): string {
  const diff = new Date(expiresAt).getTime() - Date.now();
  if (diff <= 0) return "Expired";
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  if (days > 0) return `${days}d ${hours}h left`;
  const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  if (hours > 0) return `${hours}h ${mins}m left`;
  return `${mins}m left`;
}
