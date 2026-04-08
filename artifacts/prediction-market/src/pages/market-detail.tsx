import { useState, useEffect, useMemo, useRef } from "react";
import { useParams, Link, useLocation, useSearch } from "wouter";
import { ArrowLeft, Clock, Users, TrendingUp, AlertCircle, CheckCircle2, XCircle, Wallet, Share2, Check, ExternalLink } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useWallet } from "@/contexts/WalletContext";
import WalletConnectModal from "@/components/WizardConnectModal";
import {
  useGetMarket,
  useGetMarketPositions,
  usePlacePosition,
  useConfirmPosition,
  useCancelMarket,
  getGetMarketQueryKey,
  getGetMarketPositionsQueryKey,
  getListMarketsQueryKey,
  getGetStatsQueryKey,
  getGetRecentActivityQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import { formatSats, formatOdds, timeLeft, truncateAddress } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useBchPrice, formatUsd } from "@/hooks/useBchPrice";
import { ADDRESS_PREFIX, IS_CHIPNET, EXPLORER_BASE } from "@/lib/network";
import { useAdmin } from "@/contexts/AdminContext";

type HistoryPoint = { t: string; yesOdds: number };

function useMarketHistory(marketId: string) {
  return useQuery<{ points: HistoryPoint[] }>({
    queryKey: ["market-history", marketId],
    queryFn: () =>
      fetch(`/api/markets/${marketId}/history`).then((r) => r.json()),
    staleTime: 30_000,
  });
}

function ProbabilityChart({ marketId, currentYesOdds }: { marketId: string; currentYesOdds: number }) {
  const { data, isLoading } = useMarketHistory(marketId);
  const W = 500, H = 100;

  const rawPoints = data?.points ?? [];

  if (isLoading || rawPoints.length === 0) {
    return (
      <div className="w-full" style={{ height: 80 }}>
        <div className="w-full h-full flex items-center justify-center text-xs text-muted-foreground font-mono">
          {isLoading ? "Loading…" : "No positions yet. Probability starts at 50%."}
        </div>
      </div>
    );
  }

  const color = currentYesOdds >= 50 ? "#22c55e" : "#ef4444";
  const n = rawPoints.length;

  // Map index → x, value → y
  const xs = (i: number) => (n === 1 ? 0 : (i / (n - 1)) * W);
  const ys = (v: number) => H - (v / 100) * H;

  // For a single point, draw a flat horizontal line across the full width
  const displayPoints = n === 1
    ? [{ ...rawPoints[0], _x: 0 }, { ...rawPoints[0], _x: W }]
    : rawPoints.map((p, i) => ({ ...p, _x: xs(i) }));

  const linePts = displayPoints.map((p) => `${p._x},${ys(p.yesOdds)}`).join(" ");
  const areaPts = `0,${H} ${linePts} ${W},${H}`;

  // Date labels: up to 4 evenly spaced from the real timestamps
  const labelIndices = n <= 4
    ? rawPoints.map((_, i) => i)
    : [0, Math.floor(n / 3), Math.floor((2 * n) / 3), n - 1];

  const dateLabels = labelIndices.map((i) => {
    const d = new Date(rawPoints[i].t);
    return { x: xs(i), label: `${d.getMonth() + 1}/${d.getDate()}` };
  });

  const gradId = `grad-real-${marketId}`;

  return (
    <div className="w-full max-w-full overflow-hidden">
      <svg viewBox={`0 0 ${W} ${H + 18}`} className="w-full max-w-full block" preserveAspectRatio="none" style={{ height: 80 }}>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.25" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {[25, 50, 75].map((y) => (
          <line key={y} x1={0} y1={ys(y)} x2={W} y2={ys(y)}
            stroke="hsl(217.2 32.6% 17.5%)" strokeWidth="0.8" strokeDasharray="4 4" />
        ))}
        <polygon points={areaPts} fill={`url(#${gradId})`} />
        <polyline points={linePts} fill="none" stroke={color} strokeWidth="1.8"
          strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={displayPoints[displayPoints.length - 1]._x} cy={ys(rawPoints[n - 1].yesOdds)} r="3" fill={color} />
        {dateLabels.map(({ x, label }) => (
          <text key={`${x}-${label}`} x={x} y={H + 14} textAnchor="middle" fontSize="7"
            fill="hsl(215 20.2% 45%)" fontFamily="monospace">{label}</text>
        ))}
        <text x={W - 2} y={ys(25) - 2} textAnchor="end" fontSize="7" fill="hsl(215 20.2% 45%)" fontFamily="monospace">25%</text>
        <text x={W - 2} y={ys(50) - 2} textAnchor="end" fontSize="7" fill="hsl(215 20.2% 45%)" fontFamily="monospace">50%</text>
        <text x={W - 2} y={ys(75) - 2} textAnchor="end" fontSize="7" fill="hsl(215 20.2% 45%)" fontFamily="monospace">75%</text>
      </svg>
    </div>
  );
}

// Default fallback only; the actual price comes from market.pricePerShareSats
const DEFAULT_SATS_PER_SHARE = 100_000;

const betSchema = z.object({
  walletAddress: z.string().min(10, "Enter a valid BCH address").refine(
    (v) => v.startsWith("bitcoincash:") || v.startsWith("bchtest:") || v.length > 20,
    "Enter a valid BCH address"
  ),
  side: z.enum(["yes", "no"]),
  shares: z.coerce.number().int().min(1, "Minimum 1 share"),
});
type BetForm = z.infer<typeof betSchema>;

export default function MarketDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const search = useSearch();
  const qc = useQueryClient();
  const { toast } = useToast();
  const [selectedSide, setSelectedSide] = useState<"yes" | "no">("yes");
  const tradeRef = useRef<HTMLDivElement>(null);
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [txSending, setTxSending] = useState(false);
  const { address: walletAddress, isConnected, canSign, sendBetOnChain, startConnect } = useWallet();
  const bchPrice = useBchPrice();
  const { adminSecret } = useAdmin();

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const { data: market, isLoading } = useGetMarket(id!, {
    query: { enabled: !!id, queryKey: getGetMarketQueryKey(id!) },
  });

  const { data: positionsData } = useGetMarketPositions(id!, {
    query: { enabled: !!id, queryKey: getGetMarketPositionsQueryKey(id!) },
  });

  // Step 1 of 3: register the position in the DB, get back the CashScript contract address
  const placeBet = usePlacePosition();

  // Step 3 of 3: record the on-chain tx hash after broadcast
  const confirmBet = useConfirmPosition();

  const cancelMarketMut = useCancelMarket({
    mutation: {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      onSuccess: (raw: any) => {
        qc.invalidateQueries({ queryKey: getGetMarketQueryKey(id!) });
        qc.invalidateQueries({ queryKey: getListMarketsQueryKey() });
        if (raw.refund) {
          toast({ title: "Market cancelled: participants refunded", description: `Refund tx: ${raw.refund.txHash.slice(0, 20)}…` });
        } else {
          toast({ title: "Market cancelled", description: raw.refundError ?? "No confirmed positions to refund." });
        }
      },
      onError: (err: Error) => {
        toast({ title: "Cancel failed", description: err.message, variant: "destructive" });
      },
    },
  });

  const handleCancelMarket = () => {
    if (!confirm("Cancel this market and refund all participants? This cannot be undone.")) return;
    cancelMarketMut.mutate({ id: id! });
  };

  const form = useForm<BetForm>({
    resolver: zodResolver(betSchema),
    defaultValues: { walletAddress: "", side: "yes", shares: 10 },
  });

  useEffect(() => {
    const params = new URLSearchParams(search);
    const side = params.get("side");
    if (side === "yes" || side === "no") {
      setSelectedSide(side);
      form.setValue("side", side);
    }
    const focus = params.get("focus");
    if (focus === "trade") {
      setTimeout(() => {
        tradeRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 50);
    }
  }, [search, form]);

  useEffect(() => {
    form.setValue("walletAddress", walletAddress ?? "", { shouldValidate: false });
  }, [walletAddress, form]);

  // Hoisted so button handlers can use it without going into the JSX tree
  const odds = useMemo(
    () => market
      ? formatOdds(
          market.yesPoolSats,
          market.noPoolSats,
          (market as any).yesOddsChange ?? 0,
          (market as any).initialYesOdds ?? 50,
        )
      : { yes: 50, no: 50, yesChange: 0 },
    [market],
  );


  const onSubmit = async (data: BetForm) => {
    if (!market) return;

    if (!canSign) {
      toast({
        title: "Wallet session expired",
        description: "Please reconnect your wallet to place an on-chain trade.",
        variant: "destructive",
      });
      startConnect("walletconnect");
      return;
    }

    const pricePerShare = market?.pricePerShareSats ?? DEFAULT_SATS_PER_SHARE;
    const amountSats = Math.max(data.shares * pricePerShare, 546);

    setTxSending(true);
    try {
      // ── Step 1: Register the position in the DB and get the unique CashScript address ──
      // The server derives a P2SH20 contract address locked to:
      //   this participant's wallet + this market's admin key + expiry + this position ID
      let pending: { id: string; contractAddress?: string | null };
      try {
        pending = await placeBet.mutateAsync({
          data: ({
            marketId: market.id,
            walletAddress: data.walletAddress,
            side: data.side,
            amountSats,
            referralCode: localStorage.getItem("cashmarket_ref") ?? undefined,
          } as any),
        });
      } catch (err: unknown) {
        throw new Error(`Failed to register position: ${(err as Error).message}`);
      }

      const contractAddress = pending.contractAddress;
      if (!contractAddress) {
        throw new Error("Server did not return a CashScript contract address");
      }

      // ── Step 2: Build the transaction and send BCH to the CashScript contract ──
      // The P2SH20 address (bchtest:p...) is the CashScript contract.
      // Funds here are locked by code enforced by the BCH network.
      let txHash: string;
      try {
        txHash = await sendBetOnChain({
          contractAddress,
          amountSats,
          changeAddress: data.walletAddress,
          userPrompt: `Buy ${data.shares} ${data.side.toUpperCase()} shares: "${market.title.slice(0, 40)}"`,
        });
      } catch (err: unknown) {
        throw new Error(`Transaction failed: ${(err as Error).message}`);
      }

      // ── Step 3: Confirm the position with the on-chain txHash ──
      // This updates the market pool sizes and marks the position as confirmed.
      await confirmBet.mutateAsync({ id: pending.id, data: { txHash } });

      // Refresh all relevant queries
      qc.invalidateQueries({ queryKey: getGetMarketQueryKey(id!) });
      qc.invalidateQueries({ queryKey: getGetMarketPositionsQueryKey(id!) });
      qc.invalidateQueries({ queryKey: getListMarketsQueryKey() });
      qc.invalidateQueries({ queryKey: getGetStatsQueryKey() });
      qc.invalidateQueries({ queryKey: getGetRecentActivityQueryKey() });

      toast({
        title: "Trade confirmed on-chain ✓",
        description: `TX: ${txHash.slice(0, 16)}..., locked in CashScript contract`,
      });
      form.reset();
      navigate("/portfolio");
    } catch (err: unknown) {
      toast({
        title: "Trade failed",
        description: (err as Error).message,
        variant: "destructive",
      });
    } finally {
      setTxSending(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-40 bg-muted rounded animate-pulse" />
        <div className="h-64 bg-card border border-border rounded-lg animate-pulse" />
      </div>
    );
  }

  if (!market) {
    return (
      <div className="text-center py-16 text-muted-foreground">
        Market not found. <Link href="/"><span className="text-primary cursor-pointer">Back to markets</span></Link>
      </div>
    );
  }

  const isOpen = market.status === "open" && new Date(market.expiresAt) > new Date();
  const totalPool = market.yesPoolSats + market.noPoolSats;

  return (
    <div className="space-y-6 max-w-full overflow-x-hidden">
      <div className="flex items-center gap-2">
        <Link href="/">
          <button className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors" data-testid="btn-back">
            <ArrowLeft className="w-4 h-4" />
            Markets
          </button>
        </Link>
        <span className="text-muted-foreground">/</span>
        <span className="text-xs font-mono px-1.5 py-0.5 rounded bg-muted text-muted-foreground">{market.category}</span>
      </div>

      <div className="grid lg:grid-cols-3 gap-6 min-w-0">
        <div className="lg:col-span-2 space-y-4 min-w-0">
          <div className="border border-border rounded-lg bg-card p-5 w-full min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-4">
              <div className="flex-1 min-w-0">
                <h1 className="text-lg font-bold leading-snug mb-2" data-testid="text-market-title">{market.title}</h1>
                <p className="text-sm text-muted-foreground break-words">{market.description}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                <button
                  onClick={handleShare}
                  data-testid="btn-share"
                  className="p-1.5 rounded-lg border border-border hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
                  title="Copy link"
                >
                  {copied ? <Check className="w-4 h-4 text-green-400" /> : <Share2 className="w-4 h-4" />}
                </button>
                <div className={`px-2 py-1 rounded text-xs font-medium border ${
                  market.status === "resolved"
                    ? market.resolvedOutcome === "yes" ? "bg-green-500/10 text-green-400 border-green-500/20" : "bg-red-500/10 text-red-400 border-red-500/20"
                    : isOpen ? "bg-primary/10 text-primary border-primary/20" : "bg-yellow-500/10 text-yellow-400 border-yellow-500/20"
                }`}>
                  {market.status === "resolved" ? `Resolved: ${market.resolvedOutcome?.toUpperCase()}` : isOpen ? "Open" : "Expired"}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:gap-3 mb-4 min-w-0">
              <div className="bg-muted rounded-md p-2.5 sm:p-3 min-w-0">
                <div className="text-[11px] sm:text-xs text-muted-foreground mb-1">Volume</div>
                <div className="font-mono text-[13px] sm:text-sm font-bold break-words">{formatSats(market.totalVolumeSats)}</div>
                {bchPrice && <div className="text-[11px] sm:text-xs text-muted-foreground mt-0.5 break-words">{formatUsd(market.totalVolumeSats, bchPrice)}</div>}
              </div>
              <div className="bg-muted rounded-md p-2.5 sm:p-3 min-w-0">
                <div className="text-[11px] sm:text-xs text-muted-foreground mb-1">Positions</div>
                <div className="font-mono text-[13px] sm:text-sm font-bold flex items-center gap-1 min-w-0">
                  <Users className="w-3 h-3 shrink-0" />
                  <span className="truncate">{market.positionCount}</span>
                </div>
              </div>
              <div className="bg-muted rounded-md p-2.5 sm:p-3 min-w-0">
                <div className="text-[11px] sm:text-xs text-muted-foreground mb-1">{market.status === "resolved" ? "Resolved" : "Expires"}</div>
                <div className="font-mono text-[13px] sm:text-sm font-bold flex flex-col sm:flex-row sm:items-center gap-1 min-w-0">
                  <Clock className="w-3 h-3 shrink-0" />
                  <span className="leading-tight">
                    {market.status === "resolved" && market.resolvedAt
                      ? new Date(market.resolvedAt).toLocaleDateString()
                      : timeLeft(market.expiresAt)}
                  </span>
                </div>
              </div>
            </div>

            <div className="mb-2">
              <div className="flex flex-col sm:flex-row sm:justify-between gap-1 text-xs font-mono mb-1.5">
                <span className="text-green-400 font-bold flex items-center gap-1.5">
                  YES: {market.outcomeYes} ({odds.yes}%)
                  {odds.yesChange !== 0 && (
                    <span className={`font-mono text-xs ${odds.yesChange > 0 ? "text-green-400" : "text-red-400"}`}>
                      {odds.yesChange > 0 ? "↑" : "↓"}{Math.abs(odds.yesChange)}%
                    </span>
                  )}
                </span>
                <span className="text-red-400 font-bold flex items-center gap-1.5">
                  {odds.yesChange !== 0 && (
                    <span className={`font-mono text-xs ${odds.yesChange < 0 ? "text-green-400" : "text-red-400"}`}>
                      {odds.yesChange < 0 ? "↑" : "↓"}{Math.abs(odds.yesChange)}%
                    </span>
                  )}
                  NO: {market.outcomeNo} ({odds.no}%)
                </span>
              </div>
              <div className="h-3 rounded-full bg-muted overflow-hidden flex">
                <div className="h-full bg-green-500 transition-all" style={{ width: `${odds.yes}%` }} />
                <div className="h-full bg-red-500 flex-1" />
              </div>
              <div className="flex flex-col sm:flex-row sm:justify-between gap-0.5 text-xs text-muted-foreground mt-1 font-mono">
                <span className="truncate">{formatSats(market.yesPoolSats)} pooled</span>
                <span className="truncate">{formatSats(market.noPoolSats)} pooled</span>
              </div>
            </div>

            <div className="border border-border rounded-lg bg-muted/10 p-3 mb-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-muted-foreground">YES probability · history</span>
                <span className={`text-xs font-bold font-mono ${odds.yes >= 50 ? "text-green-400" : "text-red-400"}`}>{odds.yes}%</span>
              </div>
              <ProbabilityChart marketId={market.id} currentYesOdds={odds.yes} />
            </div>

            <div className="border border-border rounded-md p-3 bg-muted/30">
              <div className="text-xs text-muted-foreground font-semibold mb-1">Resolution Criteria</div>
              <p className="text-xs text-foreground/80 leading-relaxed break-words">{market.resolutionCriteria}</p>
            </div>
          </div>

          <div className="border border-border rounded-lg bg-card p-4 w-full min-w-0">
            <div className="flex items-center gap-2 mb-3">
              <TrendingUp className="w-4 h-4 text-primary" />
              <span className="text-sm font-semibold">Positions ({positionsData?.positions.length ?? 0})</span>
            </div>
            {!positionsData?.positions.length ? (
              <div className="text-sm text-muted-foreground text-center py-4">No positions yet.</div>
            ) : (
              <div className="space-y-2">
                {positionsData.positions.map((p) => (
                  <div key={p.id} className="py-2 border-b border-border last:border-0 text-xs" data-testid={`row-position-${p.id}`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <span className={`px-1.5 py-0.5 rounded font-mono font-bold ${p.side === "yes" ? "bg-green-500/10 text-green-400" : "bg-red-500/10 text-red-400"}`}>
                          {p.side.toUpperCase()}
                        </span>
                        <span className="text-muted-foreground font-mono truncate">{truncateAddress(p.walletAddress)}</span>
                      </div>
                      <div className="flex items-center gap-3 flex-shrink-0">
                        <span className="font-mono font-bold">{formatSats(p.amountSats)}</span>
                        <span className={`text-xs px-1 py-0.5 rounded ${
                          p.status === "confirmed" ? "text-green-400" :
                          p.status === "claimed" ? "text-blue-400" :
                          p.status === "pending" ? "text-yellow-400" : "text-muted-foreground"
                        }`}>{p.status}</span>
                      </div>
                    </div>
                    {p.txHash && (
                      <a
                        href={`${EXPLORER_BASE}/${p.txHash}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-0.5 font-mono text-muted-foreground/60 hover:text-primary transition-colors block text-[10px] break-all"
                      >
                        tx: {p.txHash.slice(0, 12)}...{p.txHash.slice(-6)} ↗
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="min-w-0">
          {isOpen ? (
            <div ref={tradeRef} className="border border-primary/30 rounded-lg bg-card p-4 sticky top-20 w-full min-w-0">
              <div className="text-sm font-semibold mb-4">Buy Shares</div>

              {(() => {
                if (!walletAddress || !positionsData?.positions.length) return null;
                const addr = walletAddress.toLowerCase();
                const mine = positionsData.positions.filter(
                  (p) => p.walletAddress?.toLowerCase() === addr && p.status === "confirmed"
                );
                if (!mine.length) return null;
                const yesSats = mine.filter((p) => p.side === "yes").reduce((s, p) => s + p.amountSats, 0);
                const noSats  = mine.filter((p) => p.side === "no").reduce((s, p) => s + p.amountSats, 0);
                return (
                  <div className="mb-4 rounded-lg bg-muted/50 border border-border px-3 py-2 text-xs space-y-1">
                    <div className="text-muted-foreground font-medium mb-1">Your position</div>
                    {yesSats > 0 && (
                      <div className="flex justify-between">
                        <span className="text-green-400">YES</span>
                        <span className="font-mono font-semibold">{formatSats(yesSats)}</span>
                      </div>
                    )}
                    {noSats > 0 && (
                      <div className="flex justify-between">
                        <span className="text-red-400">NO</span>
                        <span className="font-mono font-semibold">{formatSats(noSats)}</span>
                      </div>
                    )}
                  </div>
                );
              })()}

              <div className="grid grid-cols-2 gap-2 mb-4">
                <button
                  data-testid="btn-side-yes"
                  onClick={() => {
                    setSelectedSide("yes");
                    form.setValue("side", "yes");
                  }}
                  className={`py-2.5 rounded-md font-mono font-bold text-sm border-2 transition-all ${
                    selectedSide === "yes"
                      ? "bg-green-500/20 border-green-500 text-green-400"
                      : "bg-muted border-border text-muted-foreground hover:border-green-500/50"
                  }`}
                >
                  YES {odds.yes}%
                </button>
                <button
                  data-testid="btn-side-no"
                  onClick={() => {
                    setSelectedSide("no");
                    form.setValue("side", "no");
                  }}
                  className={`py-2.5 rounded-md font-mono font-bold text-sm border-2 transition-all ${
                    selectedSide === "no"
                      ? "bg-red-500/20 border-red-500 text-red-400"
                      : "bg-muted border-border text-muted-foreground hover:border-red-500/50"
                  }`}
                >
                  NO {odds.no}%
                </button>
              </div>

              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
                {isConnected && walletAddress ? (
                  <div className="flex items-center gap-2 bg-primary/5 border border-primary/20 rounded-lg px-3 py-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-400 shrink-0" />
                    <span className="text-xs font-mono text-primary flex-1 truncate">{walletAddress}</span>
                  </div>
                ) : isConnected ? (
                  <div className="flex items-center gap-2 bg-primary/5 border border-primary/20 rounded-lg px-3 py-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-400 shrink-0" />
                    <span className="text-xs font-mono text-muted-foreground flex-1 truncate">Connected — fetching address…</span>
                  </div>
                ) : (
                  <div>
                    <input
                      {...form.register("walletAddress")}
                      data-testid="input-wallet-address"
                      className="w-full bg-muted border border-border rounded-lg px-3 py-2 text-xs font-mono focus:outline-none focus:border-primary/50 placeholder-muted-foreground"
                      placeholder={`${ADDRESS_PREFIX}:q...`}
                    />
                    <button
                      type="button"
                      onClick={() => setWalletModalOpen(true)}
                      className="mt-1.5 w-full flex items-center justify-center gap-1.5 text-xs text-primary hover:underline"
                    >
                      <Wallet className="w-3 h-3" />
                      Connect wallet to auto-fill
                    </button>
                    {form.formState.errors.walletAddress && (
                      <p className="text-xs text-destructive mt-1">{form.formState.errors.walletAddress.message}</p>
                    )}
                  </div>
                )}

                <div>
                  <div className="relative">
                    <input
                      {...form.register("shares")}
                      data-testid="input-amount-sats"
                      type="number"
                      min={1}
                      step={1}
                      placeholder="10"
                      className="w-full bg-muted border border-border rounded-lg px-3 py-2.5 pr-20 text-sm font-mono focus:outline-none focus:border-primary/50"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground font-mono">shares</span>
                  </div>
                  {form.formState.errors.shares && (
                    <p className="text-xs text-destructive mt-1">{form.formState.errors.shares.message}</p>
                  )}
                  <div className="grid grid-cols-5 gap-1 mt-2">
                    {[1, 10, 50, 100, 500].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => form.setValue("shares", n)}
                        className="py-1 text-xs rounded-md bg-muted hover:bg-muted/80 text-muted-foreground hover:text-foreground transition-colors border border-border font-mono"
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>

                {(() => {
                  const shares = Math.max(1, Math.floor(Number(form.watch("shares")) || 1));
                  const pricePerShare = market.pricePerShareSats ?? DEFAULT_SATS_PER_SHARE;
                  const costSats = shares * pricePerShare;
                  // Parimutuel payout: your stake / winning pool × total pool × 0.98
                  // This estimate changes every time a new position arrives.
                  const winPool = selectedSide === "yes" ? market.yesPoolSats : market.noPoolSats;
                  const losePool = selectedSide === "yes" ? market.noPoolSats : market.yesPoolSats;
                  const totalAfter = winPool + losePool + costSats;
                  const winPoolAfter = winPool + costSats;
                  const grossPayout = Math.floor(costSats * totalAfter / winPoolAfter);
                  const fee = Math.floor(grossPayout * 0.02);
                  const netPayout = grossPayout - fee;
                  const profit = netPayout - costSats;
                  return (
                    <div className="rounded-lg border border-border bg-muted/20 p-3 text-xs space-y-1.5">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Your stake</span>
                        <span className="font-mono font-medium">{formatSats(costSats)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Current {selectedSide.toUpperCase()} odds</span>
                        <span className="font-mono font-medium">{selectedSide === "yes" ? odds.yes : odds.no}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Platform fee (2%)</span>
                        <span className="font-mono text-muted-foreground">−{formatSats(fee)}</span>
                      </div>
                      <div className="border-t border-border pt-1.5 flex justify-between font-semibold">
                        <span>Return if {selectedSide.toUpperCase()} wins</span>
                        <span className={`font-mono ${profit > 0 ? "text-green-400" : "text-muted-foreground"}`}>
                          {formatSats(netPayout)}{" "}
                          {profit > 0 && <span className="text-xs font-normal text-green-400/80">(+{formatSats(profit)})</span>}
                        </span>
                      </div>
                      <p className="text-muted-foreground/50 text-[10px] leading-tight pt-0.5">
                        Estimate based on current pool. More {selectedSide.toUpperCase()} positions → lower return. More {selectedSide === "yes" ? "NO" : "YES"} positions → higher return.
                      </p>
                    </div>
                  );
                })()}

                {isConnected && !canSign && (
                  <div className="flex items-center gap-2 rounded-lg bg-yellow-500/10 border border-yellow-500/20 px-3 py-2 text-xs text-yellow-400">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    Session expired. Reconnect your wallet to sign transactions.
                  </div>
                )}

                <button
                  type="submit"
                  data-testid="btn-place-position"
                  disabled={txSending || placeBet.isPending}
                  className={`w-full rounded-xl py-3 text-sm font-bold hover:opacity-90 transition-all disabled:opacity-60 ${
                    selectedSide === "yes"
                      ? "bg-green-500 text-white shadow-lg shadow-green-500/20"
                      : "bg-red-500 text-white shadow-lg shadow-red-500/20"
                  }`}
                >
                  {txSending
                    ? "Check your wallet to sign →"
                    : placeBet.isPending
                    ? "Recording trade..."
                    : (() => {
                        const n = Math.max(1, Math.floor(Number(form.watch("shares")) || 1));
                        const side = selectedSide.toUpperCase();
                        const costBch = ((n * (market.pricePerShareSats ?? DEFAULT_SATS_PER_SHARE)) / 1e8).toFixed(4).replace(/\.?0+$/, "");
                        return `Buy ${n} ${side} share${n !== 1 ? "s" : ""} · ${costBch} BCH`;
                      })()}
                </button>
              </form>
            </div>
          ) : market.status === "cancelled" ? (
            <div className="border border-border rounded-lg bg-card p-4 space-y-3">
              <div className="flex items-center gap-2 text-muted-foreground">
                <XCircle className="w-5 h-5" />
                <span className="font-bold">Market Cancelled</span>
              </div>
              <p className="text-xs text-muted-foreground">
                This market was cancelled. All confirmed participants were refunded on-chain.
              </p>
              {(market as any).payoutTxHash && (
                <div className="border-t border-border pt-2.5 space-y-1">
                  <div className="text-xs text-muted-foreground">Refund transaction</div>
                  <div className="font-mono text-xs text-primary/80 break-all">{(market as any).payoutTxHash}</div>
                  <a
                    href={`${EXPLORER_BASE}/${(market as any).payoutTxHash}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors"
                  >
                    View on explorer <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}
            </div>
          ) : market.status === "resolved" ? (
            <div className="border border-border rounded-lg bg-card p-4 space-y-3">
              <div className={`flex items-center gap-2 ${market.resolvedOutcome === "yes" ? "text-green-400" : "text-red-400"}`}>
                <CheckCircle2 className="w-5 h-5" />
                <span className="font-bold">Resolved: {market.resolvedOutcome?.toUpperCase()}</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Resolved on {market.resolvedAt ? new Date(market.resolvedAt).toLocaleDateString() : "N/A"}. Winners were paid out automatically via the CashScript contract.
              </p>
              {(market as any).payoutTxHash && (
                <div className="border-t border-border pt-2.5 space-y-1">
                  <div className="text-xs text-muted-foreground">Payout transaction</div>
                  <div className="font-mono text-xs text-primary/80 break-all">{(market as any).payoutTxHash}</div>
                  <a
                    href={`${EXPLORER_BASE}/${(market as any).payoutTxHash}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors"
                  >
                    View on explorer <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}
            </div>
          ) : (
            <div className="border border-yellow-500/20 rounded-lg bg-yellow-500/5 p-4 space-y-3">
              <div className="flex items-center gap-2 text-yellow-400">
                <AlertCircle className="w-5 h-5" />
                <span className="font-bold">Market Expired</span>
              </div>
              <p className="text-xs text-muted-foreground">
                This market has passed its resolution date. Awaiting resolution by the market creator.
              </p>
              <Link href={`/resolve/${market.id}`}>
                <button className="w-full border border-yellow-500/40 text-yellow-400 rounded-md py-1.5 text-xs font-medium hover:bg-yellow-500/10 transition-colors" data-testid="btn-resolve-market">
                  Resolve Market
                </button>
              </Link>
              {adminSecret && (
                <button
                  onClick={handleCancelMarket}
                  disabled={cancelMarketMut.isPending}
                  className="w-full border border-red-500/30 text-red-400 rounded-md py-1.5 text-xs font-medium hover:bg-red-500/10 transition-colors disabled:opacity-40"
                  data-testid="btn-cancel-market"
                >
                  {cancelMarketMut.isPending ? "Cancelling…" : "Cancel & Refund All Participants"}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
      {walletModalOpen && <WalletConnectModal onClose={() => setWalletModalOpen(false)} />}
    </div>
  );
}
