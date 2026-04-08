import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { Link, useSearch } from "wouter";
import { TrendingUp, Activity, Zap, Flame, Users, ChevronRight, ChevronLeft, ArrowUpRight, ArrowDownRight, Repeat2, Gift } from "lucide-react";
import {
  CandlestickSeries,
  ColorType,
  createChart,
  CrosshairMode,
  type IChartApi,
  type ISeriesApi,
  type UTCTimestamp,
} from "lightweight-charts";
import {
  useListMarkets,
  useGetTrendingMarkets,
  useGetRecentActivity,
  getListMarketsQueryKey,
} from "@workspace/api-client-react";
import { formatSats, truncateAddress, formatOdds, timeLeft } from "@/lib/utils";
import { useBchPrice, formatUsd } from "@/hooks/useBchPrice";
import type { Market } from "@workspace/api-client-react";

type OhlcPoint = { t: number; open: number; high: number; low: number; close: number };
type HistoryPoint = { t: string; yesOdds: number };

function getCoinGeckoId(market: Market): string | null {
  const title = (market.title ?? "").toLowerCase();
  const cat = (market.category ?? "").toLowerCase();

  // Order matters: "bitcoin cash" also includes the substring "bitcoin".
  if (
    title.includes("bitcoin cash") ||
    cat.includes("bitcoin cash") ||
    title.includes(" bch") ||
    title.includes("bch ") ||
    title.endsWith("bch") ||
    title.startsWith("bch")
  ) {
    return "bitcoin-cash";
  }

  if (
    title.includes("bitcoin") ||
    cat.includes("bitcoin") ||
    title.includes(" btc") ||
    title.includes("btc ") ||
    title.endsWith("btc") ||
    title.startsWith("btc")
  ) {
    return "bitcoin";
  }
  return null;
}

function useCoinGeckoOhlc(coinId: string | null) {
  const [points, setPoints] = useState<OhlcPoint[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!coinId) {
      setPoints([]);
      return;
    }

    const cacheKey = `cg_ohlc_${coinId}`;
    const ttl = 5 * 60 * 1000;

    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached) as { t: number; points: OhlcPoint[] };
        if (Date.now() - parsed.t < ttl && Array.isArray(parsed.points)) {
          setPoints(parsed.points);
          return;
        }
      }
    } catch {}

    const ctrl = new AbortController();
    setLoading(true);
    fetch(
      `https://api.coingecko.com/api/v3/coins/${encodeURIComponent(coinId)}/ohlc?vs_currency=usd&days=1`,
      { signal: ctrl.signal }
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const rows = (Array.isArray(d) ? d : []) as Array<[number, number, number, number, number]>;
        const next = rows
          .filter((r) => Array.isArray(r) && r.length === 5 && r.every((v) => typeof v === "number"))
          .map((r) => ({ t: r[0], open: r[1], high: r[2], low: r[3], close: r[4] }));

        if (next.length > 1) {
          setPoints(next);
          try {
            localStorage.setItem(cacheKey, JSON.stringify({ t: Date.now(), points: next }));
          } catch {}
          return;
        }

        setPoints([]);
      })
      .catch(() => setPoints([]))
      .finally(() => setLoading(false));

    return () => ctrl.abort();
  }, [coinId]);

  return { points, loading };
}

function useMarketYesOddsHistory(marketId: string | undefined) {
  const [points, setPoints] = useState<HistoryPoint[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!marketId) {
      setPoints([]);
      return;
    }

    const cacheKey = `mkt_hist_${marketId}`;
    const ttl = 30 * 1000;

    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached) as { t: number; points: HistoryPoint[] };
        if (Date.now() - parsed.t < ttl && Array.isArray(parsed.points)) {
          setPoints(parsed.points);
          return;
        }
      }
    } catch {}

    const ctrl = new AbortController();
    setLoading(true);
    fetch(`/api/markets/${encodeURIComponent(marketId)}/history`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const raw = (d?.points ?? []) as HistoryPoint[];
        const next = raw
          .filter((p) => p && typeof p.t === "string" && typeof p.yesOdds === "number" && Number.isFinite(p.yesOdds));
        setPoints(next);
        try {
          localStorage.setItem(cacheKey, JSON.stringify({ t: Date.now(), points: next }));
        } catch {}
      })
      .catch(() => setPoints([]))
      .finally(() => setLoading(false));

    return () => ctrl.abort();
  }, [marketId]);

  return { points, loading };
}

function PredictionHistoryChart({ marketId, currentYesOdds, initialYesOdds }: { marketId: string; currentYesOdds: number; initialYesOdds: number }) {
  const { points, loading } = useMarketYesOddsHistory(marketId);
  const W = 500;
  const H = 110;

  const raw = points ?? [];
  const startYes = Number.isFinite(initialYesOdds) ? Math.max(0, Math.min(100, initialYesOdds)) : 50;
  const endYes = Number.isFinite(currentYesOdds) ? Math.max(0, Math.min(100, currentYesOdds)) : startYes;
  const data = raw.length >= 2
    ? raw
    : [
        { t: new Date(Date.now() - 60 * 60 * 1000).toISOString(), yesOdds: startYes },
        { t: new Date().toISOString(), yesOdds: endYes },
      ];
  const n = data.length;

  const xs = (i: number) => (n === 1 ? 0 : (i / (n - 1)) * W);

  // Render YES and NO in two distinct vertical lanes so close values (e.g. 52/48)
  // don't overlap visually.
  const pad = 6;
  const mid = H / 2;
  const laneH = mid - pad;
  const yTop = (v: number) => pad + (1 - (Math.max(0, Math.min(100, v)) / 100)) * laneH;
  const yBottom = (v: number) => mid + pad + (1 - (Math.max(0, Math.min(100, v)) / 100)) * laneH;

  const yesPts = data.map((p, i) => `${xs(i)},${yTop(p.yesOdds)}`).join(" ");
  const noPts = data.map((p, i) => `${xs(i)},${yBottom(100 - p.yesOdds)}`).join(" ");

  const yesColor = "#22c55e";
  const noColor = "#f97316";

  const last = data[data.length - 1];
  const lastYes = last ? last.yesOdds : currentYesOdds;
  const lastNo = 100 - lastYes;
  const lastX = xs(n - 1);

  return (
    <div className="w-full h-full overflow-hidden">
      {loading && raw.length === 0 ? (
        <div className="w-full h-full flex items-center justify-center text-xs text-muted-foreground font-mono">Loading…</div>
      ) : (
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-full block" preserveAspectRatio="none">
          {[25, 50, 75].map((y) => (
            <g key={y}>
              <line
                x1={0}
                y1={yTop(y)}
                x2={W}
                y2={yTop(y)}
                stroke="rgba(255,255,255,0.10)"
                strokeWidth="0.8"
                strokeDasharray="4 4"
              />
              <line
                x1={0}
                y1={yBottom(y)}
                x2={W}
                y2={yBottom(y)}
                stroke="rgba(255,255,255,0.10)"
                strokeWidth="0.8"
                strokeDasharray="4 4"
              />
            </g>
          ))}

          <polyline points={noPts} fill="none" stroke={noColor} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          <polyline points={yesPts} fill="none" stroke={yesColor} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />

          {/* End dots with soft halo (Kalshi-style) */}
          <circle cx={lastX} cy={yTop(lastYes)} r={9} fill={yesColor} opacity={0.18} />
          <circle cx={lastX} cy={yTop(lastYes)} r={4} fill={yesColor} />
          <circle cx={lastX} cy={yBottom(lastNo)} r={9} fill={noColor} opacity={0.18} />
          <circle cx={lastX} cy={yBottom(lastNo)} r={4} fill={noColor} />
        </svg>
      )}
    </div>
  );
}

function LightweightCandlestickChart({ points }: { points: OhlcPoint[] }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);

  const getThemeOptions = useCallback(() => {
    const isDark = document.documentElement.classList.contains("dark");
    const scaleTextColor = isDark ? "#E5E7EB" : "#0F172A";
    const gridLineColor = isDark ? "rgba(255,255,255,0.10)" : "rgba(15,23,42,0.10)";

    return {
      layout: {
        background: { type: ColorType.Solid as const, color: "transparent" },
        textColor: scaleTextColor,
        fontSize: 11,
        attributionLogo: false,
      },
      grid: {
        vertLines: { color: gridLineColor },
        horzLines: { color: gridLineColor },
      },
    };
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    if (chartRef.current) return;

    const initialWidth = Math.max(0, el.clientWidth);
    const initialHeight = Math.max(0, el.clientHeight);

    const themeOptions = getThemeOptions();

    const chart = createChart(el, {
      width: initialWidth,
      height: initialHeight,
      autoSize: true,
      layout: themeOptions.layout,
      grid: themeOptions.grid,
      crosshair: {
        mode: CrosshairMode.Normal,
      },
      rightPriceScale: {
        borderVisible: false,
        scaleMargins: { top: 0.2, bottom: 0.2 },
      },
      timeScale: {
        borderVisible: false,
        timeVisible: true,
        secondsVisible: false,
      },
      handleScroll: false,
      handleScale: false,
    });

    const series = chart.addSeries(CandlestickSeries, {
      upColor: "#22c55e",
      downColor: "#ef4444",
      borderUpColor: "#22c55e",
      borderDownColor: "#ef4444",
      wickUpColor: "#22c55e",
      wickDownColor: "#ef4444",
    });

    chartRef.current = chart;
    seriesRef.current = series;

    const applyTheme = () => {
      chart.applyOptions(getThemeOptions());
    };
    applyTheme();

    const mo = new MutationObserver(() => {
      applyTheme();
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    const ro = new ResizeObserver(() => {
      chart.applyOptions({ width: el.clientWidth, height: el.clientHeight });
      chart.timeScale().fitContent();
    });
    ro.observe(el);

    return () => {
      mo.disconnect();
      ro.disconnect();
      chartRef.current = null;
      seriesRef.current = null;
      chart.remove();
    };
  }, [getThemeOptions]);

  useEffect(() => {
    const chart = chartRef.current;
    const series = seriesRef.current;
    if (!chart || !series) return;

    const data = points
      .filter((p) => [p.open, p.high, p.low, p.close].every((v) => typeof v === "number" && Number.isFinite(v)))
      .map((p) => ({
        time: Math.floor(p.t / 1000) as UTCTimestamp,
        open: p.open,
        high: p.high,
        low: p.low,
        close: p.close,
      }));

    if (data.length > 1) {
      series.setData(data);
      chart.timeScale().fitContent();
    }
  }, [points]);

  return <div ref={containerRef} className="w-full h-full" />;
}

function Sparkline({ positive = true, height = 32, width = 80 }: { positive?: boolean; height?: number; width?: number }) {
  const points = positive
    ? [0.7, 0.65, 0.68, 0.6, 0.55, 0.5, 0.45, 0.4, 0.3, 0.25, 0.2, 0.15]
    : [0.2, 0.25, 0.3, 0.28, 0.35, 0.4, 0.38, 0.45, 0.5, 0.6, 0.65, 0.7];
  const jitter = (i: number) => (Math.sin(i * 1.7) * 0.08);
  const pts = points.map((v, i) => {
    const x = (i / (points.length - 1)) * width;
    const y = (v + jitter(i)) * height;
    return `${x},${y}`;
  });
  const color = positive ? "#22c55e" : "#ef4444";
  return (
    <svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className="w-full h-full">
      <polyline fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" points={pts.join(" ")} />
    </svg>
  );
}

function TrendingFeaturedCard({ market, onPrev, onNext, index, total }: { market?: Market; onPrev: () => void; onNext: () => void; index: number; total: number }) {
  if (!market) return null;
  const odds = formatOdds(
    market.yesPoolSats,
    market.noPoolSats,
    (market as any).yesOddsChange ?? 0,
    (market as any).initialYesOdds ?? 50,
  );
  const endsIn = timeLeft(market.expiresAt);
  const isLive = (market as any)?.status === "open";
  const chartPositive = odds.yes >= 50;
  const coinId = getCoinGeckoId(market);
  const { points: ohlcPoints, loading: priceLoading } = useCoinGeckoOhlc(coinId);

  const showPriceAction = !!coinId;
  const showPredictionHistory = !coinId;

  const lastPrice = ohlcPoints.length > 0 ? ohlcPoints[ohlcPoints.length - 1]!.close : null;
  const firstPrice = ohlcPoints.length > 0 ? ohlcPoints[0]!.open : null;
  const priceDelta = lastPrice !== null && firstPrice !== null ? lastPrice - firstPrice : null;
  const priceDeltaPct =
    lastPrice !== null && firstPrice !== null && firstPrice !== 0
      ? (priceDelta! / firstPrice) * 100
      : null;
  return (
    <div className="border border-border rounded-2xl bg-card overflow-hidden">
      <div className="p-6">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-center gap-3 min-w-0">
            {(market as any).logoUrl ? (
              <img
                src={(market as any).logoUrl}
                alt={market.title}
                className="w-10 h-10 rounded-xl object-cover border border-border shrink-0"
                loading="lazy"
              />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-muted border border-border flex items-center justify-center shrink-0">
                <span className="text-base">
                  {market.category === "Sports" ? "⚽" :
                   market.category === "Politics" ? "🗳️" :
                   market.category === "Crypto Price" ? "₿" :
                   market.category === "Bitcoin" ? "₿" :
                   market.category === "DeFi" ? "🔗" :
                   market.category === "Regulation" ? "⚖️" : "📊"}
                </span>
              </div>
            )}

            <div className="min-w-0">
              <h2 className="text-xl font-bold leading-snug line-clamp-2">{market.title}</h2>
              <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                <span className="px-2 py-0.5 rounded-full bg-muted text-muted-foreground font-medium">{market.category}</span>
                <span className="font-mono">Ends in {endsIn}</span>
              </div>
            </div>
          </div>

          {isLive && (
            <div className="shrink-0 flex items-center gap-1.5 text-xs font-semibold text-red-400">
              <span className="w-2 h-2 rounded-full bg-red-400" />
              LIVE
            </div>
          )}
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1">
            <div className="grid grid-cols-2 gap-3">
              <Link href={`/markets/${market.id}?side=yes&focus=trade`}>
                <button className="rounded-xl bg-green-500/10 border border-green-500/20 px-4 py-3 text-left hover:bg-green-500/15 transition-colors">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-green-400">YES</span>
                    {odds.yesChange !== 0 && (
                      <span className={`text-xs font-semibold flex items-center gap-0.5 ${odds.yesChange >= 0 ? "text-green-400" : "text-red-400"}`}>
                        {odds.yesChange >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                        {Math.abs(odds.yesChange)}%
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-2xl font-bold tabular-nums text-foreground">{odds.yes}%</div>
                  <div className="text-xs text-muted-foreground mt-0.5 font-mono">{formatSats(market.yesPoolSats)} pooled</div>
                </button>
              </Link>

              <Link href={`/markets/${market.id}?side=no&focus=trade`}>
                <button className="rounded-xl bg-red-500/10 border border-red-500/20 px-4 py-3 text-left hover:bg-red-500/15 transition-colors">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-red-400">NO</span>
                    {odds.yesChange !== 0 && (
                      <span className={`text-xs font-semibold flex items-center gap-0.5 ${odds.yesChange < 0 ? "text-green-400" : "text-red-400"}`}>
                        {odds.yesChange < 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                        {Math.abs(odds.yesChange)}%
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-2xl font-bold tabular-nums text-foreground">{odds.no}%</div>
                  <div className="text-xs text-muted-foreground mt-0.5 font-mono">{formatSats(market.noPoolSats)} pooled</div>
                </button>
              </Link>
            </div>

            <div className="mt-4 flex items-center justify-between">
              <div className="text-xs text-muted-foreground font-mono">
                {formatSats(market.totalVolumeSats)} Vol.
              </div>
              <Link href={`/markets/${market.id}`}>
                <button className="bg-primary text-primary-foreground text-sm font-semibold px-5 py-2 rounded-lg hover:bg-primary/90 transition-colors">
                  Trade →
                </button>
              </Link>
            </div>
          </div>

          {showPriceAction ? (
            <div className="lg:col-span-2 border border-border/50 rounded-2xl bg-muted/20 p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="text-xs text-muted-foreground font-medium">Price action</div>
                <div className="text-xs text-muted-foreground font-mono">
                  {lastPrice !== null ? (
                    <span className="tabular-nums">
                      ${lastPrice.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                      {priceDelta !== null && priceDeltaPct !== null && (
                        <span className={`ml-2 ${priceDelta >= 0 ? "text-green-400" : "text-red-400"}`}>
                          {priceDelta >= 0 ? "+" : ""}
                          {priceDeltaPct.toFixed(2)}%
                        </span>
                      )}
                    </span>
                  ) : (
                    endsIn
                  )}
                </div>
              </div>
              <div className="w-full overflow-hidden" style={{ height: 160 }}>
                {coinId && (priceLoading || ohlcPoints.length > 1) ? (
                  <LightweightCandlestickChart points={ohlcPoints} />
                ) : (
                  <Sparkline positive={chartPositive} height={140} />
                )}
              </div>
            </div>
          ) : showPredictionHistory ? (
            <div className="lg:col-span-2 border border-border/50 rounded-2xl bg-muted/20 p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="text-xs text-muted-foreground font-medium">People predict (YES)</div>
                <div className="text-xs text-muted-foreground font-mono tabular-nums">{odds.yes}%</div>
              </div>
              <div className="w-full overflow-hidden" style={{ height: 160 }}>
                <PredictionHistoryChart
                  marketId={market.id}
                  currentYesOdds={odds.yes}
                  initialYesOdds={(market as any).initialYesOdds ?? 50}
                />
              </div>
            </div>
          ) : null}
        </div>

        <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Users className="w-3.5 h-3.5" />
            {market.positionCount} positions
          </span>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5">
              <img src="/logo.jpg" alt="CashMarket" className="w-4 h-4 rounded object-contain opacity-70" />
              <span className="font-medium">CashMarket</span>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-border px-6 py-3 flex items-center justify-between bg-muted/20">
        <div className="flex items-center gap-2">
          <button onClick={onPrev} className="p-1.5 rounded-lg hover:bg-muted transition-colors text-muted-foreground">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-1.5">
            {Array.from({ length: total }).map((_, i) => (
              <div key={i} className={`rounded-full transition-all ${i === index ? "w-4 h-1.5 bg-primary" : "w-1.5 h-1.5 bg-muted-foreground/30"}`} />
            ))}
          </div>
          <button onClick={onNext} className="p-1.5 rounded-lg hover:bg-muted transition-colors text-muted-foreground">
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
        <span className="text-xs text-muted-foreground">{index + 1} / {total}</span>
      </div>
    </div>
  );
}

function GridMarketCard({ market }: { market: Market }) {
  const odds = formatOdds(
    market.yesPoolSats,
    market.noPoolSats,
    (market as any).yesOddsChange ?? 0,
    (market as any).initialYesOdds ?? 50,
  );
  const isNew = (Date.now() - new Date(market.createdAt).getTime()) < 7 * 24 * 60 * 60 * 1000;
  const chance = odds.yes;
  const donutRadius = 18;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const donutOffset = donutCircumference * (1 - chance / 100);
  return (
    <Link href={`/markets/${market.id}`}>
      <div
        data-testid={`card-market-${market.id}`}
        className="border border-border rounded-2xl bg-card p-4 hover:border-primary/40 hover:shadow-md transition-all cursor-pointer group h-full flex flex-col"
      >
        <div className="flex items-start gap-3">
          {(market as any).logoUrl ? (
            <img
              src={(market as any).logoUrl}
              alt={market.title}
              className="w-10 h-10 rounded-lg object-cover border border-border shrink-0"
              loading="lazy"
            />
          ) : (
            <div className="w-10 h-10 rounded-lg bg-muted border border-border flex items-center justify-center shrink-0">
              <span className="text-base">
                {market.category === "Sports" ? "⚽" :
                 market.category === "Politics" ? "🗳️" :
                 market.category === "Crypto Price" ? "₿" :
                 market.category === "Bitcoin" ? "₿" :
                 market.category === "DeFi" ? "🔗" :
                 market.category === "Regulation" ? "⚖️" : "📊"}
              </span>
            </div>
          )}

          <h3 className="text-sm font-semibold leading-snug group-hover:text-primary transition-colors line-clamp-2 flex-1 pr-2">
            {market.title}
          </h3>

          <div className="shrink-0 flex flex-col items-center">
            <div className="relative w-12 h-12">
              <svg className="w-12 h-12 -rotate-90" viewBox="0 0 48 48">
                <circle
                  cx="24"
                  cy="24"
                  r={donutRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.15"
                  strokeWidth="4"
                  className="text-muted-foreground"
                />
                <circle
                  cx="24"
                  cy="24"
                  r={donutRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={donutCircumference}
                  strokeDashoffset={donutOffset}
                  className="text-red-400"
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-base font-bold tabular-nums">{chance}%</span>
              </div>
            </div>
            <span className="text-xs text-muted-foreground font-semibold -mt-1">chance</span>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <Link href={`/markets/${market.id}?side=yes&focus=trade`}>
            <button className="w-full rounded-xl py-3 text-sm font-semibold bg-green-500/10 text-green-400 hover:bg-green-500/15 transition-colors">
              Yes
            </button>
          </Link>
          <Link href={`/markets/${market.id}?side=no&focus=trade`}>
            <button className="w-full rounded-xl py-3 text-sm font-semibold bg-red-500/10 text-red-400 hover:bg-red-500/15 transition-colors">
              No
            </button>
          </Link>
        </div>

        <div className="mt-4 pt-3 border-t border-border/50 flex items-center justify-between text-muted-foreground">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <span className="font-mono">{formatSats(market.totalVolumeSats)} Vol.</span>
            {isNew && <span className="text-xs font-bold text-primary">NEW</span>}
          </div>
          <div className="flex items-center gap-3">
            <button onClick={(e) => { e.preventDefault(); }} className="p-1.5 rounded-lg hover:bg-muted/60 transition-colors">
              <Repeat2 className="w-5 h-5" />
            </button>
            <button onClick={(e) => { e.preventDefault(); }} className="p-1.5 rounded-lg hover:bg-muted/60 transition-colors">
              <Gift className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </Link>
  );
}

function BreakingListItem({ market, rank }: { market: Market; rank: number }) {
  const odds = formatOdds(
    market.yesPoolSats,
    market.noPoolSats,
    (market as any).yesOddsChange ?? 0,
    (market as any).initialYesOdds ?? 50,
  );
  const positive = odds.yes >= 50;
  return (
    <Link href={`/markets/${market.id}`}>
      <div className="flex items-center gap-4 py-4 border-b border-border/60 last:border-0 hover:bg-muted/30 px-4 -mx-4 rounded-lg transition-colors cursor-pointer group min-w-0 max-w-full">
        <span className="text-sm font-bold text-muted-foreground w-4 shrink-0">{rank}</span>
        <div className="w-10 h-10 rounded-lg bg-muted border border-border flex items-center justify-center shrink-0 text-base">
          {market.category === "Sports" ? "⚽" :
           market.category === "Politics" ? "🗳️" :
           ["Crypto Price", "Bitcoin", "DeFi"].includes(market.category) ? "₿" :
           market.category === "Commodities" ? "🛢️" :
           market.category === "Finance" ? "💹" : "📊"}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-semibold group-hover:text-primary transition-colors line-clamp-1">{market.title}</div>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-base font-bold tabular-nums">{odds.yes}%</span>
            {odds.yesChange !== 0 && (
              <span className={`text-xs font-medium flex items-center gap-0.5 ${positive ? "text-green-400" : "text-red-400"}`}>
                {positive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                {Math.abs(odds.yesChange)}%
              </span>
            )}
          </div>
        </div>
        <div className="shrink-0 hidden sm:block">
          <Sparkline positive={positive} width={72} height={28} />
        </div>
        <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
      </div>
    </Link>
  );
}

const CATEGORY_SUBCATS: Record<string, string[]> = {
  Politics: ["All", "Elections", "US Senate", "Global", "Gov Policy", "Treaties"],
  Sports: [
    "All",
    "FIFA World Cup",
    "UEFA Champions League",
    "UEFA Europa League",
    "UEFA Conference League",
    "Premier League",
    "LaLiga",
    "Ligue 1",
    "Saudi Pro League",
    "MLS",
    "NBA",
    "NFL",
    "UFC",
    "Tennis",
  ],
  Crypto: ["All", "BTC", "BCH", "Up/Down", "Above/Below", "Price Range", "Protocols", "TVL", "Tokens"],
  Commodities: ["All", "Gold", "Silver", "Crude Oil", "Natural Gas", "Copper", "Wheat"],
  Finance: [
    "All",
    "AAPL",
    "MSFT",
    "AMZN",
    "GOOGL",
    "META",
    "NVDA",
    "TSLA",
    "BRK.B",
    "JPM",
    "V",
    "MA",
    "XOM",
    "UNH",
    "JNJ",
    "WMT",
    "PG",
    "KO",
    "PEP",
    "NKE",
    "DIS",
  ],
  Regulation: ["All", "US", "EU", "Asia", "Global"],
  Development: ["All", "CashScript", "Tokens", "BCH Upgrades", "dApps"],
};

function CategoryView({ category, markets, loading }: { category: string; markets: Market[]; loading: boolean }) {
  const [activeSub, setActiveSub] = useState("All");
  const subcats = CATEGORY_SUBCATS[category] ?? ["All"];
  const filtered = activeSub === "All" ? markets : markets.filter(m =>
    m.title.toLowerCase().includes(activeSub.toLowerCase()) ||
    m.category === activeSub
  );

  return (
    <div className="flex gap-6">
      <aside className="hidden lg:block w-44 shrink-0">
        <div className="space-y-0.5">
          {subcats.map((sub) => (
            <button
              key={sub}
              onClick={() => setActiveSub(sub)}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors flex items-center justify-between ${
                activeSub === sub ? "bg-muted font-semibold text-foreground" : "text-muted-foreground hover:bg-muted/50"
              }`}
            >
              <span>{sub}</span>
              {sub === "All" && <span className="text-xs font-mono text-muted-foreground">{markets.length}</span>}
            </button>
          ))}
        </div>
      </aside>

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl font-bold">{category}</h1>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none mb-5 pb-1">
          {subcats.map((sub) => (
            <button
              key={sub}
              onClick={() => setActiveSub(sub)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                activeSub === sub
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              {sub}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {[1, 2, 3, 4, 5, 6].map(i => <div key={i} className="border border-border rounded-xl bg-card h-44 animate-pulse" />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="border border-border rounded-xl bg-card p-10 text-center">
            <p className="text-muted-foreground text-sm">No markets in this category yet.</p>
            <Link href="/create"><button className="text-sm text-primary hover:underline mt-2">Request a market →</button></Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {filtered.map(m => <GridMarketCard key={m.id} market={m} />)}
          </div>
        )}
      </div>
    </div>
  );
}

export default function HomePage() {
  const search = useSearch();
  const params = new URLSearchParams(search);
  const catParam = params.get("cat") ?? "trending";

  const isTrending = catParam === "trending" || catParam === "All" || catParam === "";
  const isBreaking = catParam === "breaking";
  const isNew = catParam === "new";
  const isCategoryView = !isTrending && !isBreaking && !isNew;

  const category = isCategoryView ? catParam : undefined;

  const resolvedCategory = useMemo(() => {
    if (!category) return undefined;
    if (["Crypto", "Crypto Price", "Bitcoin", "DeFi"].includes(category)) return "Crypto";
    return category;
  }, [category]);

  const shouldFetchAllForCategory = resolvedCategory === "Crypto";

  const { data: marketsData, isLoading: marketsLoading } = useListMarkets(
    { status: "open", category: shouldFetchAllForCategory ? undefined : resolvedCategory, limit: 30 },
    { query: { queryKey: getListMarketsQueryKey({ status: "open", category: shouldFetchAllForCategory ? undefined : resolvedCategory }) } }
  );
  const { data: allMarketsData } = useListMarkets(
    { limit: 30 },
    { query: { queryKey: getListMarketsQueryKey({ limit: 30 }) } }
  );

  const { data: trending } = useGetTrendingMarkets({ limit: 8 });
  const { data: activity } = useGetRecentActivity({ limit: 8 });
  const bchPrice = useBchPrice();

  const rawMarkets = marketsData?.markets ?? [];
  const markets = useMemo(() => {
    if (resolvedCategory !== "Crypto") return rawMarkets;
    return rawMarkets.filter((m) => ["Crypto Price", "Bitcoin", "DeFi"].includes(m.category));
  }, [rawMarkets, resolvedCategory]);
  const allMarkets = allMarketsData?.markets ?? [];
  const trendingMarkets = trending?.markets ?? [];

  const [featuredIndex, setFeaturedIndex] = useState(0);

  const featuredMarkets = trendingMarkets.length > 0 ? trendingMarkets : markets;
  const total = Math.min(featuredMarkets.length, 5);

  const next = useCallback(() => setFeaturedIndex(i => (i + 1) % total), [total]);
  const prev = useCallback(() => setFeaturedIndex(i => (i - 1 + total) % total), [total]);

  useEffect(() => {
    if (!isTrending) return;
    const t = setInterval(next, 6000);
    return () => clearInterval(t);
  }, [isTrending, next]);

  useEffect(() => {
    setFeaturedIndex(0);
  }, [catParam]);

  const [breakingFilter, setBreakingFilter] = useState("All");
  const breakingMarkets = allMarkets.filter(m =>
    breakingFilter === "All" || m.category === breakingFilter ||
    (breakingFilter === "Crypto" && ["Crypto Price", "Bitcoin", "DeFi"].includes(m.category))
  );

  const newMarkets = [...allMarkets].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const chipsScrollRef = useRef<HTMLDivElement>(null);
  const [activeTopic, setActiveTopic] = useState("All");

  const topicChips = useMemo(() => {
    return ["All", "Sports", "Politics", "Crypto", "Commodities", "Finance", "Regulation", "Development"];
  }, []);

  const marketsForGrid = useMemo(() => {
    if (activeTopic === "All") return markets;
    if (activeTopic === "Crypto") return markets.filter((m) => ["Crypto Price", "Bitcoin", "DeFi"].includes(m.category));
    return markets.filter((m) => m.category === activeTopic);
  }, [activeTopic, markets]);

  const scrollChips = (dir: "left" | "right") => {
    const el = chipsScrollRef.current;
    if (!el) return;
    const amount = Math.max(240, Math.floor(el.clientWidth * 0.7));
    el.scrollBy({ left: dir === "left" ? -amount : amount, behavior: "smooth" });
  };

  const Sidebar = () => (
    <div className="space-y-4">
      {trendingMarkets.length > 0 && (
        <div className="border border-border rounded-xl bg-card p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-primary" />
              <span className="text-sm font-semibold">Breaking news</span>
            </div>
            <Link href="/?cat=breaking">
              <button className="text-xs text-muted-foreground hover:text-primary transition-colors">See all →</button>
            </Link>
          </div>
          <div className="space-y-0.5">
            {trendingMarkets.slice(0, 3).map((m, i) => {
              const odds = formatOdds(
                m.yesPoolSats,
                m.noPoolSats,
                (m as any).yesOddsChange ?? 0,
                (m as any).initialYesOdds ?? 50,
              );
              return (
                <Link key={m.id} href={`/markets/${m.id}`}>
                  <div className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-muted cursor-pointer group">
                    <span className="text-xs font-mono text-muted-foreground w-4 shrink-0">{i + 1}</span>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-medium line-clamp-2 group-hover:text-primary transition-colors leading-snug">{m.title}</div>
                      <div className="text-xs font-mono text-muted-foreground mt-0.5">{formatSats(m.totalVolumeSats)}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-bold text-primary">{odds.yes}%</div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {trendingMarkets.length > 3 && (
        <div className="border border-border rounded-xl bg-card p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Flame className="w-4 h-4 text-orange-400" />
              <span className="text-sm font-semibold">Hot topics</span>
            </div>
          </div>
          <div className="space-y-0.5">
            {trendingMarkets.slice(3, 8).map((m, i) => (
              <Link key={m.id} href={`/markets/${m.id}`}>
                <div className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-muted cursor-pointer group">
                  <span className="text-xs font-mono text-muted-foreground w-4 shrink-0">{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium line-clamp-1 group-hover:text-primary transition-colors">{m.title}</div>
                  </div>
                  <div className="text-xs font-mono text-primary">{formatSats(m.totalVolumeSats)}</div>
                  <Flame className="w-3.5 h-3.5 text-orange-400/70 shrink-0" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {(() => {
        const events = Array.isArray(activity?.events) ? activity.events : [];
        return (
          events.length > 0 && (
        <div className="border border-border rounded-xl bg-card p-4">
          <div className="flex items-center gap-2 mb-3">
            <Activity className="w-4 h-4 text-primary" />
            <span className="text-sm font-semibold">Recent Activity</span>
          </div>
          <div className="space-y-0.5">
            {events.slice(0, 5).map((e) => (
              <div key={e.id} className="flex items-start gap-2.5 py-2 border-b border-border/50 last:border-0">
                <div className={`w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0 ${
                  e.type === "market_created" ? "bg-blue-400" :
                  e.type === "position_placed" ? "bg-primary" : "bg-yellow-400"
                }`} />
                <div className="flex-1 min-w-0">
                  <div className="text-xs text-foreground/80 line-clamp-1">{e.marketTitle}</div>
                  <div className="text-xs font-mono text-muted-foreground mt-0.5">
                    {e.type === "position_placed" && e.walletAddress && (
                      <span>{truncateAddress(e.walletAddress)} traded {e.side?.toUpperCase()}</span>
                    )}
                    {e.type === "market_created" && <span>Market created</span>}
                    {e.type === "market_resolved" && <span>Resolved</span>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
          )
        );
      })()}

    </div>
  );

  if (isCategoryView) {
    return (
      <div className="space-y-4">
        <CategoryView category={resolvedCategory!} markets={markets} loading={marketsLoading} />
      </div>
    );
  }

  if (isBreaking) {
    return (
      <div className="grid lg:grid-cols-3 gap-6 min-w-0">
        <div className="lg:col-span-2 space-y-4 min-w-0">
          <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/10 via-primary/5 to-transparent p-6 flex items-center justify-between overflow-hidden relative">
            <div>
              <div className="text-xs text-muted-foreground mb-1">{new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</div>
              <h1 className="text-2xl font-bold mb-1">Breaking News</h1>
              <p className="text-sm text-muted-foreground">Markets that moved the most in the last 24 hours</p>
            </div>
            <div className="hidden sm:flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-red-500/20 border border-red-500/30 flex items-center justify-center">
                <ArrowDownRight className="w-6 h-6 text-red-400" />
              </div>
              <div className="w-12 h-12 rounded-full bg-green-500/20 border border-green-500/30 flex items-center justify-center">
                <ArrowUpRight className="w-6 h-6 text-green-400" />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-1">
            {["All", "Politics", "Sports", "Crypto", "Bitcoin", "DeFi"].map((f) => (
              <button
                key={f}
                onClick={() => setBreakingFilter(f)}
                className={`shrink-0 px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                  breakingFilter === f ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/80"
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <div className="border border-border rounded-xl bg-card overflow-hidden">
            {marketsLoading ? (
              <div className="p-6 space-y-4">{[1,2,3].map(i => <div key={i} className="h-14 rounded-lg bg-muted animate-pulse" />)}</div>
            ) : breakingMarkets.length === 0 ? (
              <div className="p-10 text-center text-sm text-muted-foreground">No markets found.</div>
            ) : (
              <div className="px-4 py-2 overflow-x-hidden">
                {breakingMarkets.map((m, i) => (
                  <BreakingListItem key={m.id} market={m} rank={i + 1} />
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="min-w-0"><Sidebar /></div>
      </div>
    );
  }

  if (isNew) {
    return (
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-bold">New</h1>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-1">
            {["All", "Politics", "Sports", "Crypto", "Bitcoin", "DeFi", "Regulation", "Development"].map((f) => (
              <button
                key={f}
                className="shrink-0 px-3 py-1.5 rounded-full text-xs font-medium bg-muted text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors first:bg-primary first:text-primary-foreground"
              >
                {f}
              </button>
            ))}
          </div>

          {marketsLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[1,2,3,4].map(i => <div key={i} className="border border-border rounded-xl bg-card h-44 animate-pulse" />)}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {newMarkets.map(m => <GridMarketCard key={m.id} market={m} />)}
            </div>
          )}
        </div>
        <div><Sidebar /></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {featuredMarkets.length > 0 && (
        <div className="grid lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            {(() => {
              const safeTotal = featuredMarkets.length;
              const safeIndex = Math.min(Math.max(featuredIndex, 0), Math.max(safeTotal - 1, 0));
              const safeMarket = featuredMarkets[safeIndex];
              return (
            <TrendingFeaturedCard
              market={safeMarket}
              onPrev={prev}
              onNext={next}
              index={safeIndex}
              total={safeTotal}
            />
              );
            })()}
          </div>

          <div className="border border-border rounded-2xl bg-card p-4 flex flex-col">
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-semibold">Breaking news</div>
                <Link href="/?cat=breaking">
                  <button className="text-xs text-muted-foreground hover:text-primary transition-colors">See all →</button>
                </Link>
              </div>
              <div className="mt-2 divide-y divide-border/50">
                {(trendingMarkets.length > 0 ? trendingMarkets : markets)
                  .slice(0, 3)
                  .map((m, i) => {
                    const o = formatOdds(
                      m.yesPoolSats,
                      m.noPoolSats,
                      (m as any).yesOddsChange ?? 0,
                      (m as any).initialYesOdds ?? 50,
                    );
                    const positive = o.yes >= 50;
                    return (
                      <Link key={m.id} href={`/markets/${m.id}`}>
                        <div className="py-3 flex items-center gap-3 cursor-pointer hover:bg-muted/30 -mx-2 px-2 rounded-lg transition-colors">
                          <div className="text-xs font-mono text-muted-foreground w-4 shrink-0">{i + 1}</div>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium line-clamp-2 leading-snug">{m.title}</div>
                          </div>
                          <div className="shrink-0 text-right">
                            <div className="text-sm font-bold tabular-nums">{o.yes}%</div>
                            {o.yesChange !== 0 && (
                              <div className={`text-xs flex items-center justify-end gap-0.5 ${positive ? "text-green-400" : "text-red-400"}`}>
                                {positive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                                {Math.abs(o.yesChange)}%
                              </div>
                            )}
                          </div>
                        </div>
                      </Link>
                    );
                  })}
              </div>
            </div>

            <div className="mt-4">
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-semibold">Hot topics</div>
                <Link href="/">
                  <button className="text-xs text-muted-foreground hover:text-primary transition-colors">Browse →</button>
                </Link>
              </div>
              <div className="mt-2 divide-y divide-border/50">
                {["Politics", "Sports", "Crypto Price", "Bitcoin", "DeFi"].slice(0, 5).map((cat, i) => {
                  const count = allMarkets.filter((m) => m.category === cat).length;
                  const label = cat === "Crypto Price" ? "Crypto" : cat;
                  return (
                    <Link key={cat} href={`/?cat=${encodeURIComponent(cat)}`}>
                      <div className="py-2.5 flex items-center gap-3 cursor-pointer hover:bg-muted/30 -mx-2 px-2 rounded-lg transition-colors">
                        <div className="text-xs font-mono text-muted-foreground w-4 shrink-0">{i + 1}</div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium line-clamp-1">{label}</div>
                        </div>
                        <div className="text-xs font-mono text-muted-foreground shrink-0">{count}</div>
                        <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                      </div>
                    </Link>
                  );
                })}
              </div>

              <div className="mt-3">
                <Link href="/markets">
                  <button className="w-full rounded-xl border border-border bg-muted/30 hover:bg-muted/50 transition-colors py-2 text-sm font-semibold">
                    Explore all
                  </button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      <div>
        <div className="flex items-end justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold">All markets</h1>
            <div className="text-xs text-muted-foreground mt-0.5 font-mono">
              {formatSats(markets.reduce((sum, m) => sum + (m.totalVolumeSats ?? 0), 0))} Vol.
            </div>
          </div>

        </div>

        <div className="mt-3 flex items-center gap-2">
          <button
            onClick={() => scrollChips("left")}
            className="hidden sm:inline-flex p-2 rounded-lg border border-border bg-card hover:bg-muted transition-colors text-muted-foreground"
            aria-label="Scroll left"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div
            ref={chipsScrollRef}
            className="flex items-center gap-2 overflow-x-auto scrollbar-none flex-1 pb-1"
          >
            {topicChips.map((t) => (
              <button
                key={t}
                onClick={() => setActiveTopic(t)}
                className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                  activeTopic === t
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:bg-muted/80"
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <button
            onClick={() => scrollChips("right")}
            className="hidden sm:inline-flex p-2 rounded-lg border border-border bg-card hover:bg-muted transition-colors text-muted-foreground"
            aria-label="Scroll right"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

        </div>
      </div>

      {marketsLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {[1,2,3,4,5,6,7,8].map((i) => (
            <div key={i} className="border border-border rounded-2xl bg-card h-56 animate-pulse" />
          ))}
        </div>
      ) : marketsForGrid.length === 0 ? (
        <div className="border border-border rounded-2xl bg-card p-10 text-center">
          <p className="text-muted-foreground text-sm">No markets found.</p>
          <Link href="/create"><button className="text-sm text-primary hover:underline mt-2">Request a market →</button></Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {marketsForGrid.map((m) => (
            <GridMarketCard key={m.id} market={m} />
          ))}
        </div>
      )}
    </div>
  );
}
