import { useState } from "react";
import { Trophy, Medal, TrendingUp, Coins, Target } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { formatSats, truncateAddress, cn } from "@/lib/utils";
import { useWallet } from "@/contexts/WalletContext";

interface LeaderboardEntry {
  rank: number;
  walletAddress: string;
  totalBetSats: number;
  totalPositions: number;
  correctPositions: number;
  resolvedPositions: number;
  totalClaimedSats: number;
  accuracy: number | null;
  points: number;
}

function fetchLeaderboard(): Promise<{ leaderboard: LeaderboardEntry[] }> {
  return fetch("/api/stats/leaderboard").then((r) => r.json());
}

const RANK_ICONS: Record<number, React.ReactNode> = {
  1: <Trophy className="w-4 h-4 text-yellow-400" />,
  2: <Medal className="w-4 h-4 text-slate-300" />,
  3: <Medal className="w-4 h-4 text-orange-400" />,
};

type Tab = "volume" | "accuracy";

export default function LeaderboardPage() {
  const [tab, setTab] = useState<Tab>("volume");
  const { address } = useWallet();

  const { data, isLoading } = useQuery({
    queryKey: ["leaderboard"],
    queryFn: fetchLeaderboard,
    staleTime: 60_000,
  });

  const entries = data?.leaderboard ?? [];

  const sorted = [...entries].sort((a, b) => {
    if (tab === "volume") return b.totalBetSats - a.totalBetSats;
    if (tab === "accuracy") {
      if (a.accuracy === null && b.accuracy === null) return 0;
      if (a.accuracy === null) return 1;
      if (b.accuracy === null) return -1;
      return b.accuracy - a.accuracy || b.resolvedPositions - a.resolvedPositions;
    }
    return 0;
  });

  const tabs: { key: Tab; label: string }[] = [
    { key: "volume", label: "Most Volume" },
    { key: "accuracy", label: "Most Accurate" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Trophy className="w-5 h-5 text-yellow-400" />
          <h1 className="text-xl font-bold">Leaderboard</h1>
        </div>
        <p className="text-sm text-muted-foreground">Top traders on CashMarket ranked by volume and prediction accuracy.</p>
      </div>

      <div className="flex gap-1 p-1 bg-muted rounded-lg w-fit">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            data-testid={`tab-leaderboard-${t.key}`}
            className={cn(
              "px-4 py-1.5 rounded-md text-sm font-medium transition-colors",
              tab === t.key ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="border border-border rounded-lg bg-card p-4 h-16 animate-pulse" />
          ))}
        </div>
      ) : entries.length === 0 ? (
        <div className="border border-border rounded-lg bg-card p-12 text-center text-muted-foreground">
          No traders yet. Be the first to trade!
        </div>
      ) : (
        <div className="space-y-2">
          {sorted.map((entry, i) => {
            const rank = i + 1;
            const isMe = address && entry.walletAddress === address;
            const accuracyColor =
              entry.accuracy === null
                ? "text-muted-foreground"
                : entry.accuracy >= 60
                ? "text-green-400"
                : entry.accuracy >= 40
                ? "text-yellow-400"
                : "text-red-400";

            return (
              <div
                key={entry.walletAddress}
                data-testid={`leaderboard-row-${rank}`}
                className={cn(
                  "border rounded-xl bg-card p-4 flex items-center gap-4 transition-colors",
                  isMe ? "border-primary/50 bg-primary/5" : "border-border",
                  rank === 1 && "border-yellow-400/40 bg-yellow-400/5"
                )}
              >
                <div className="w-8 flex items-center justify-center shrink-0">
                  {RANK_ICONS[rank] ?? (
                    <span className="text-sm font-mono font-bold text-muted-foreground">#{rank}</span>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-medium truncate">
                      {truncateAddress(entry.walletAddress, 10)}
                    </span>
                    {isMe && (
                      <span className="text-xs px-1.5 py-0.5 rounded-full bg-primary/15 text-primary border border-primary/25 shrink-0">
                        You
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 mt-0.5 text-xs text-muted-foreground">
                    <span>{entry.totalPositions} predictions</span>
                    {entry.resolvedPositions > 0 && (
                      <span className="text-green-400">{entry.correctPositions}/{entry.resolvedPositions} correct</span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-right text-xs shrink-0">
                  <div>
                    <div className="flex items-center justify-end gap-1 text-muted-foreground mb-0.5">
                      <Coins className="w-3 h-3" />
                      <span>Volume</span>
                    </div>
                    <div className="font-mono font-bold">{formatSats(entry.totalBetSats)}</div>
                  </div>
                  <div>
                    <div className="flex items-center justify-end gap-1 text-muted-foreground mb-0.5">
                      <Target className="w-3 h-3" />
                      <span>Accuracy</span>
                    </div>
                    <div className={cn("font-mono font-bold", accuracyColor)}>
                      {entry.accuracy !== null ? `${entry.accuracy}%` : "—"}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="border border-border rounded-lg bg-muted/30 p-4 flex items-center gap-3 text-xs text-muted-foreground">
        <Target className="w-4 h-4 shrink-0 text-primary" />
        <span>Accuracy updates once a market you traded in resolves. Only resolved markets count toward your accuracy score.</span>
      </div>
    </div>
  );
}
