import { useState } from "react";
import { Gift, CheckCircle, Search, Star, Users, TrendingUp, Clock } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useListPositions, getListPositionsQueryKey } from "@workspace/api-client-react";
import { useWallet } from "@/contexts/WalletContext";
import { truncateAddress } from "@/lib/utils";

export default function RewardsPage() {
  const [walletInput, setWalletInput] = useState("");
  const [manualAddress, setManualAddress] = useState<string | undefined>(undefined);

  const { address: connectedAddress, isConnected } = useWallet();
  const walletAddress = isConnected && connectedAddress ? connectedAddress : manualAddress;

  const { data: positionsData } = useListPositions(
    { walletAddress, limit: 500 },
    { query: { queryKey: getListPositionsQueryKey({ walletAddress }), enabled: !!walletAddress } }
  );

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

  const predictionPoints = (positionsData?.positions.length ?? 0) * 100;
  const referralPoints = referralData?.totalPointsFromReferrals ?? 0;
  const totalPoints = predictionPoints + referralPoints;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (walletInput.trim()) setManualAddress(walletInput.trim());
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Gift className="w-5 h-5 text-primary" />
          <h1 className="text-xl font-bold">Rewards</h1>
        </div>
        <p className="text-sm text-muted-foreground">Earn points by trading and referring friends.</p>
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
        <div className="space-y-3">
          <form onSubmit={handleSearch} className="flex gap-2">
            <input
              value={walletInput}
              onChange={(e) => setWalletInput(e.target.value)}
              className="flex-1 bg-muted border border-border rounded-md px-3 py-2 text-sm font-mono focus:outline-none focus:border-primary/60 placeholder-muted-foreground"
              placeholder="Enter BCH wallet address (bchtest:q...)"
            />
            <button
              type="submit"
              className="flex items-center gap-1.5 bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm font-medium hover:bg-primary/90 transition-colors"
            >
              <Search className="w-4 h-4" />
              Search
            </button>
          </form>
          <p className="text-xs text-center text-muted-foreground">
            Or use the <span className="text-primary font-medium">Sign In</span> button in the top right to connect your wallet.
          </p>
        </div>
      )}

      {walletAddress && (
        <>
          <div className="border border-primary/30 rounded-xl bg-primary/5 p-5 text-center">
            <p className="text-xs text-muted-foreground mb-1 uppercase tracking-wider font-semibold">Total Points</p>
            <p className="text-5xl font-bold font-mono text-primary">{totalPoints.toLocaleString()}</p>
            <p className="text-xs text-muted-foreground mt-1">pts</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="border border-border rounded-xl bg-card p-4 flex flex-col gap-2">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <TrendingUp className="w-3.5 h-3.5 text-primary" />
                <span>From Predictions</span>
              </div>
              <p className="font-mono font-bold text-lg">{predictionPoints.toLocaleString()}</p>
              <p className="text-xs text-muted-foreground">
                {positionsData?.positions.length ?? 0} prediction{(positionsData?.positions.length ?? 0) !== 1 ? "s" : ""} × 100 pts
              </p>
            </div>
            <div className="border border-border rounded-xl bg-card p-4 flex flex-col gap-2">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Users className="w-3.5 h-3.5 text-primary" />
                <span>From Referrals</span>
              </div>
              <p className="font-mono font-bold text-lg">{referralPoints.toLocaleString()}</p>
              <p className="text-xs text-muted-foreground">
                {referralData?.referralCount ?? 0} referral{(referralData?.referralCount ?? 0) !== 1 ? "s" : ""} × 1,000 pts
              </p>
            </div>
          </div>

          {(referralData?.referrals.length ?? 0) > 0 && (
            <div className="border border-border rounded-xl bg-card p-4 space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Referral History</p>
              <div className="space-y-1 max-h-40 overflow-y-auto">
                {referralData!.referrals.map((r) => (
                  <div key={r.refereeAddress} className="flex items-center justify-between text-xs py-1.5 border-b border-border/50 last:border-0">
                    <span className="font-mono text-muted-foreground">{truncateAddress(r.refereeAddress, 12)}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">{new Date(r.createdAt).toLocaleDateString()}</span>
                      <span className="text-primary font-semibold">+{r.pointsAwarded.toLocaleString()} pts</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="border border-border rounded-xl bg-card p-5 flex items-start gap-4">
            <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5 text-muted-foreground" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <p className="font-semibold text-sm">Actual Rewards</p>
                <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 font-medium">Coming Soon</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Points you earn now will be redeemable for real rewards: reduced fees, exclusive markets, and more. Keep trading and referring to build your balance.
              </p>
            </div>
          </div>
        </>
      )}

      {!walletAddress && (
        <div className="border border-border rounded-xl bg-card p-8 text-center space-y-3">
          <Star className="w-8 h-8 text-muted-foreground mx-auto" />
          <p className="text-sm text-muted-foreground">Connect your wallet or enter an address to see your points.</p>
        </div>
      )}
    </div>
  );
}
