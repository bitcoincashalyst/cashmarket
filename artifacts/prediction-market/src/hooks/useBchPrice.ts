import { useState, useEffect } from "react";

const CACHE_KEY = "bch_price_cache";
const CACHE_TTL = 5 * 60 * 1000;

export function useBchPrice(): number | null {
  const [price, setPrice] = useState<number | null>(() => {
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        const { p, t } = JSON.parse(cached);
        if (Date.now() - t < CACHE_TTL) return p;
      }
    } catch {}
    return null;
  });

  useEffect(() => {
    const cached = localStorage.getItem(CACHE_KEY);
    if (cached) {
      try {
        const { p, t } = JSON.parse(cached);
        if (Date.now() - t < CACHE_TTL) { setPrice(p); return; }
      } catch {}
    }

    fetch("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin-cash&vs_currencies=usd")
      .then((r) => r.json())
      .then((d) => {
        const p = d?.["bitcoin-cash"]?.usd as number | undefined;
        if (p) {
          setPrice(p);
          localStorage.setItem(CACHE_KEY, JSON.stringify({ p, t: Date.now() }));
        }
      })
      .catch(() => setPrice(450));
  }, []);

  return price;
}

export function formatUsd(sats: number, bchPrice: number | null): string {
  if (!bchPrice) return "";
  const usd = (sats / 1e8) * bchPrice;
  if (usd < 0.01) return "<$0.01";
  if (usd >= 1000) return `$${(usd / 1000).toFixed(1)}k`;
  return `$${usd.toFixed(2)}`;
}
