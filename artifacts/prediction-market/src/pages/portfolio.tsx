import { useState } from "react";
import { Link } from "wouter";
import { Briefcase, Search, ExternalLink, Wallet, CheckCircle, Gift, AlertCircle, Users, Copy, Check } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useListPositions, getListPositionsQueryKey } from "@workspace/api-client-react";
import { formatSats, truncateAddress, timeLeft } from "@/lib/utils";
import { useWallet } from "@/contexts/WalletContext";
import { useToast } from "@/hooks/use-toast";

function ReferralSection({
  walletAddress,
  referralCount,
  totalPoints,
  referrals,
  copied,
  setCopied,
}: {
  walletAddress: string;
  referralCount: number;
  totalPoints: number;
  referrals: { refereeAddress: string; pointsAwarded: number; createdAt: string }[];
  copied: boolean;
  setCopied: (v: boolean) => void;
}) {
  const base = window.location.origin + (import.meta.env.BASE_URL || "/").replace(/\/$/, "");

  const { data: codeData } = useQuery<{ code: string }>({
    queryKey: ["referral-code", walletAddress],
    queryFn: () =>
      fetch(`/api/stats/referral/code?address=${encodeURIComponent(walletAddress)}`).then((r) => r.json()),
    enabled: !!walletAddress,
    staleTime: Infinity,
  });

  const shortCode = codeData?.code ?? null;
  const referralLink = shortCode ? `${base}/?ref=${shortCode}` : null;

  const copyLink = () => {
    if (!referralLink) return;
    navigator.clipboard.writeText(referralLink).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="border border-border rounded-xl bg-card p-4 space-y-3" data-testid="referral-section">
      <div className="flex items-center gap-2">
        <Users className="w-4 h-4 text-primary" />
        <h3 className="font-semibold text-sm">Refer Friends · Earn Points</h3>
      </div>
      <p className="text-xs text-muted-foreground">
        Share your referral link. You earn <span className="text-foreground font-semibold">1,000 points</span> for each friend who makes their first prediction using your link.
      </p>
      <div className="flex items-center gap-2">
        <input
          readOnly
          value={referralLink ?? "Generating link…"}
          className="flex-1 bg-muted border border-border rounded-md px-3 py-1.5 text-xs font-mono focus:outline-none truncate text-muted-foreground"
        />
        <button
          onClick={copyLink}
          disabled={!referralLink}
          data-testid="btn-copy-referral"
          className="flex items-center gap-1.5 bg-primary text-primary-foreground px-3 py-1.5 rounded-md text-xs font-medium hover:bg-primary/90 transition-colors shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
          {copied ? "Copied!" : "Copy"}
        </button>
      </div>
      <div className="flex items-center gap-4 text-xs text-muted-foreground pt-1 border-t border-border">
        <span>
          <span className="text-foreground font-mono font-bold">{referralCount}</span> referrals
        </span>
        <span>
          <span className="text-primary font-mono font-bold">{totalPoints.toLocaleString()}</span> pts earned
        </span>
      </div>
      {referrals.length > 0 && (
        <div className="space-y-1 max-h-32 overflow-y-auto">
          {referrals.map((r) => (
            <div key={r.refereeAddress} className="flex items-center justify-between text-xs py-1 border-t border-border/50">
              <span className="font-mono text-muted-foreground">{truncateAddress(r.refereeAddress, 10)}</span>
              <span className="text-primary">+{r.pointsAwarded.toLocaleString()} pts</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function PortfolioPage() {
  const [walletInput, setWalletInput] = useState("");
  const [manualAddress, setManualAddress] = useState<string | undefined>(undefined);
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const { address: connectedAddress, isConnected, startConnect } = useWallet();
  const { toast } = useToast();
  const qc = useQueryClient();
  const walletAddress = isConnected && connectedAddress ? connectedAddress : manualAddress;

  const { data, isLoading } = useListPositions(
    { walletAddress, limit: 50 },
    { query: { queryKey: getListPositionsQueryKey({ walletAddress }) } }
  );

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (walletInput.trim()) setManualAddress(walletInput.trim());
  };

  const handleClaim = async (positionId: string) => {
    if (!walletAddress) return;
    setClaimingId(positionId);
    try {
      const res = await fetch(`/api/positions/${positionId}/claim`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ walletAddress }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Claim failed");
      toast({
        title: "Winnings claimed!",
        description: `${formatSats(data.payoutSats)} will be sent to your wallet within 24 hours.`,
      });
      qc.invalidateQueries({ queryKey: getListPositionsQueryKey({ walletAddress }) });
    } catch (err: unknown) {
      toast({ title: "Claim failed", description: (err as Error).message, variant: "destructive" });
    } finally {
      setClaimingId(null);
    }
  };

  const statusColor: Record<string, string> = {
    pending: "text-yellow-400 bg-yellow-500/10 border-yellow-500/20",
    confirmed: "text-blue-400 bg-blue-500/10 border-blue-500/20",
    claimed: "text-green-400 bg-green-500/10 border-green-500/20",
    cancelled: "text-muted-foreground bg-muted border-border",
  };

  const { data: referralData } = useQuery<{
    referralCount: number;
    totalPointsFromReferrals: number;
    referrals: { refereeAddress: string; pointsAwarded: number; createdAt: string }[];
  }>({
    queryKey: ["referral-stats", walletAddress],
    queryFn: () => fetch(`/api/stats/referral/${walletAddress}`).then((r) => r.json()),
    enabled: !!walletAddress,
    staleTime: 60_000,
  });

  const total = data?.positions.length ?? 0;
  const totalBet = data?.positions.reduce((s, p) => s + p.amountSats, 0) ?? 0;
  const claimed = data?.positions.filter(p => p.status === "claimed").reduce((s, p) => s + p.potentialPayoutSats, 0) ?? 0;
  const claimablePositions = data?.positions.filter(p =>
    p.market?.status === "resolved" &&
    p.market?.resolvedOutcome === p.side &&
    p.status !== "claimed"
  ) ?? [];

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Briefcase className="w-5 h-5 text-primary" />
          <h1 className="text-xl font-bold">Portfolio</h1>
        </div>
        <p className="text-sm text-muted-foreground">View your prediction positions by BCH wallet address.</p>
      </div>

      {isConnected && connectedAddress ? (
        <div className="flex items-center gap-3 p-3 rounded-xl border border-primary/20 bg-primary/5">
          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
            <CheckCircle className="w-4 h-4 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs text-muted-foreground">Connected wallet</p>
            <p className="font-mono text-xs text-primary truncate">{connectedAddress}</p>
          </div>
          <span className="w-2 h-2 rounded-full bg-green-400 shrink-0" />
        </div>
      ) : (
        <div className="space-y-2">
          <form onSubmit={handleSearch} className="flex gap-2" data-testid="form-wallet-search">
            <input
              value={walletInput}
              onChange={(e) => setWalletInput(e.target.value)}
              data-testid="input-portfolio-wallet"
              className="flex-1 bg-muted border border-border rounded-md px-3 py-2 text-sm font-mono focus:outline-none focus:border-primary/60 placeholder-muted-foreground"
              placeholder="Enter BCH wallet address (bchtest:q...)"
            />
            <button
              type="submit"
              data-testid="btn-search-wallet"
              className="flex items-center gap-1.5 bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm font-medium hover:bg-primary/90 transition-colors"
            >
              <Search className="w-4 h-4" />
              Search
            </button>
          </form>
          <button
            onClick={() => startConnect("walletconnect")}
            className="w-full flex items-center justify-center gap-2 text-sm text-primary hover:underline py-1"
          >
            <Wallet className="w-4 h-4" />
            Or connect wallet
          </button>
        </div>
      )}

      {claimablePositions.length > 0 && (
        <div className="border border-green-500/30 rounded-xl bg-green-500/5 p-4 flex items-start gap-3">
          <Gift className="w-5 h-5 text-green-400 mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-green-400">
              You have {claimablePositions.length} winning position{claimablePositions.length > 1 ? "s" : ""} to claim!
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Total claimable: {formatSats(claimablePositions.reduce((s, p) => s + p.potentialPayoutSats, 0))}
            </p>
          </div>
        </div>
      )}

      {walletAddress && data && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3" data-testid="portfolio-stats">
          {[
            { label: "Total Positions", value: String(total) },
            { label: "Total Invested", value: formatSats(totalBet) },
            { label: "Total Claimed", value: formatSats(claimed) },
            { label: "Referrals", value: String(referralData?.referralCount ?? 0) },
          ].map(s => (
            <div key={s.label} className="border border-border rounded-lg bg-card p-3">
              <div className="text-xs text-muted-foreground mb-1">{s.label}</div>
              <div className="font-mono font-bold text-sm">{s.value}</div>
            </div>
          ))}
        </div>
      )}

      {walletAddress && (
        <ReferralSection
          walletAddress={walletAddress}
          referralCount={referralData?.referralCount ?? 0}
          totalPoints={referralData?.totalPointsFromReferrals ?? 0}
          referrals={referralData?.referrals ?? []}
          copied={copied}
          setCopied={setCopied}
        />
      )}

      {isLoading ? (
        <div className="space-y-3">
          {[1,2,3].map(i => <div key={i} className="border border-border rounded-lg bg-card p-4 h-20 animate-pulse" />)}
        </div>
      ) : !walletAddress ? (
        <div className="border border-border rounded-lg bg-card p-8 text-center text-muted-foreground">
          Enter a BCH wallet address to view positions.
        </div>
      ) : data?.positions.length === 0 ? (
        <div className="border border-border rounded-lg bg-card p-8 text-center text-muted-foreground">
          No positions found for <span className="font-mono text-foreground">{truncateAddress(walletAddress)}</span>.
          <br />
          <Link href="/"><span className="text-primary cursor-pointer">Browse markets</span></Link> to make your first trade.
        </div>
      ) : (
        <div className="space-y-3">
          {data?.positions.map((p) => {
            const isWinner = p.market?.status === "resolved" && p.market?.resolvedOutcome === p.side;
            const isLoser = p.market?.status === "resolved" && p.market?.resolvedOutcome !== p.side;
            const canClaim = isWinner && p.status !== "claimed";

            return (
              <div
                key={p.id}
                data-testid={`card-position-${p.id}`}
                className={`border rounded-lg bg-card p-4 flex flex-col sm:flex-row sm:items-center gap-3 transition-colors ${
                  canClaim ? "border-green-500/40 bg-green-500/5" : isLoser ? "border-red-500/20 opacity-70" : "border-border"
                }`}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className={`text-xs font-mono font-bold px-1.5 py-0.5 rounded border ${p.side === "yes" ? "bg-green-500/10 text-green-400 border-green-500/20" : "bg-red-500/10 text-red-400 border-red-500/20"}`}>
                      {p.side.toUpperCase()}
                    </span>
                    <span className={`text-xs font-medium px-1.5 py-0.5 rounded border ${statusColor[p.status] ?? statusColor.cancelled}`}>
                      {p.status}
                    </span>
                    {isWinner && p.status !== "claimed" && (
                      <span className="text-xs px-1.5 py-0.5 rounded border bg-green-500/15 text-green-400 border-green-500/30 font-semibold">
                        WON
                      </span>
                    )}
                    {isLoser && (
                      <span className="text-xs px-1.5 py-0.5 rounded border bg-red-500/10 text-red-400 border-red-500/20">
                        LOST
                      </span>
                    )}
                  </div>
                  {p.market && (
                    <Link href={`/markets/${p.market.id}`}>
                      <div className="text-sm font-medium hover:text-primary transition-colors cursor-pointer line-clamp-1 flex items-center gap-1 group" data-testid={`link-market-${p.market.id}`}>
                        {p.market.title}
                        <ExternalLink className="w-3 h-3 text-muted-foreground group-hover:text-primary" />
                      </div>
                    </Link>
                  )}
                  {p.market && (
                    <div className="text-xs text-muted-foreground mt-0.5 font-mono">
                      {p.market.status === "resolved"
                        ? `Resolved: ${p.market.resolvedOutcome?.toUpperCase()}`
                        : timeLeft(p.market.expiresAt)}
                    </div>
                  )}
                  {p.txHash && (
                    <div className="text-xs text-muted-foreground mt-0.5 font-mono truncate">
                      TX: {p.txHash.slice(0, 20)}...
                    </div>
                  )}
                </div>

                <div className="flex flex-col sm:items-end gap-2">
                  <div className="grid grid-cols-4 gap-3 text-xs sm:text-right">
                    <div>
                      <div className="text-muted-foreground">Shares</div>
                      <div className="font-mono font-bold">
                        {(() => {
                          const price = p.market?.pricePerShareSats;
                          if (!price) return "—";
                          const n = p.amountSats / price;
                          if (n >= 100) return Math.round(n).toLocaleString();
                          if (n >= 1) return n.toFixed(n % 1 === 0 ? 0 : 2);
                          return n.toFixed(4).replace(/\.?0+$/, "");
                        })()}
                      </div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Cost</div>
                      <div className="font-mono font-bold">{formatSats(p.amountSats)}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Potential</div>
                      <div className={`font-mono font-bold ${canClaim ? "text-green-400" : "text-primary"}`}>
                        {formatSats(p.potentialPayoutSats)}
                      </div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Date</div>
                      <div className="font-mono">{new Date(p.createdAt).toLocaleDateString()}</div>
                    </div>
                  </div>

                  {canClaim && isConnected && (
                    <button
                      data-testid={`btn-claim-${p.id}`}
                      disabled={claimingId === p.id}
                      onClick={() => handleClaim(p.id)}
                      className="w-full sm:w-auto flex items-center justify-center gap-1.5 bg-green-500 hover:bg-green-400 text-white text-xs font-semibold px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
                    >
                      <Gift className="w-3.5 h-3.5" />
                      {claimingId === p.id ? "Claiming..." : `Claim ${formatSats(p.potentialPayoutSats)}`}
                    </button>
                  )}

                  {canClaim && !isConnected && (
                    <div className="flex items-center gap-1.5 text-xs text-yellow-400">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      Connect wallet to claim
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
