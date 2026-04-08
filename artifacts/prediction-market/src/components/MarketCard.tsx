import { Link, useLocation } from "wouter";
import { Flame, Repeat2, Gift, Bookmark } from "lucide-react";
import { formatSats, formatOdds } from "@/lib/utils";
import type { Market } from "@workspace/api-client-react";

export default function MarketCard({ market, hot }: { market: Market; hot?: boolean }) {
  const [, navigate] = useLocation();
  const odds = formatOdds(
    market.yesPoolSats,
    market.noPoolSats,
    (market as any).yesOddsChange ?? 0,
    (market as any).initialYesOdds ?? 50,
  );
  const isResolved = market.status === "resolved";
  const isExpired = new Date(market.expiresAt) < new Date();
  const isNew = (Date.now() - new Date(market.createdAt).getTime()) < 7 * 24 * 60 * 60 * 1000;
  const chance = odds.yes;
  const donutRadius = 18;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const donutOffset = donutCircumference * (1 - chance / 100);

  return (
    <Link href={`/markets/${market.id}`}>
      <div
        data-testid={`card-market-${market.id}`}
        className="border border-border rounded-2xl bg-card px-5 py-4 hover:border-primary/40 hover:shadow-md transition-all cursor-pointer group"
      >
        <div className="flex items-start gap-4">
          <div className="shrink-0">
            {(market as any).logoUrl ? (
              <img
                src={(market as any).logoUrl}
                alt={market.title}
                className="w-10 h-10 rounded-lg object-cover border border-border"
                loading="lazy"
              />
            ) : (
              <div className="w-10 h-10 rounded-lg bg-muted border border-border flex items-center justify-center text-base">
                {market.category === "Sports" ? "⚽" :
                 market.category === "Politics" ? "🗳️" :
                 market.category === "Crypto Price" ? "₿" :
                 market.category === "Bitcoin" ? "₿" :
                 market.category === "DeFi" ? "🔗" :
                 market.category === "Regulation" ? "⚖️" : "📊"}
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-base leading-snug group-hover:text-primary transition-colors line-clamp-2">
              {market.title}
            </h3>

            <div className="mt-1 flex items-center gap-2">
              {hot && <Flame className="w-4 h-4 text-orange-400" />}
              {isResolved ? (
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${market.resolvedOutcome === "yes" ? "bg-green-500/15 text-green-400" : "bg-red-500/15 text-red-400"}`}>
                  Resolved {market.resolvedOutcome?.toUpperCase()}
                </span>
              ) : isExpired ? (
                <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-yellow-500/15 text-yellow-400">Expired</span>
              ) : (
                <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                  {market.category}
                </span>
              )}
            </div>
          </div>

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
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              navigate(`/markets/${market.id}?side=yes&focus=trade`);
            }}
            className="w-full rounded-xl py-3 text-sm font-semibold bg-green-500/10 text-green-400 hover:bg-green-500/15 transition-colors"
          >
            Yes
          </button>
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              navigate(`/markets/${market.id}?side=no&focus=trade`);
            }}
            className="w-full rounded-xl py-3 text-sm font-semibold bg-red-500/10 text-red-400 hover:bg-red-500/15 transition-colors"
          >
            No
          </button>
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
            <button onClick={(e) => { e.preventDefault(); }} className="p-1.5 rounded-lg hover:bg-muted/60 transition-colors">
              <Bookmark className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </Link>
  );
}
