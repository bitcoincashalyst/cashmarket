import { useState } from "react";
import { useParams, useLocation, Link } from "wouter";
import { ArrowLeft, CheckCircle2, XCircle, AlertTriangle, Lock, ExternalLink } from "lucide-react";
import {
  useGetMarket,
  useResolveMarket,
  getGetMarketQueryKey,
  getListMarketsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAdmin } from "@/contexts/AdminContext";
import { formatSats, formatOdds } from "@/lib/utils";
import { EXPLORER_BASE } from "@/lib/network";

interface PayoutResult {
  txHash: string;
  payoutCount: number;
  feeSats: number;
}

export default function ResolvePage() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const qc = useQueryClient();
  const { toast } = useToast();
  const { adminSecret } = useAdmin();
  const [outcome, setOutcome] = useState<"yes" | "no" | null>(null);
  const [resolverAddress, setResolverAddress] = useState("");
  const [payoutResult, setPayoutResult] = useState<PayoutResult | null>(null);
  const [payoutError, setPayoutError] = useState<string | null>(null);
  const [resolvedOutcome, setResolvedOutcome] = useState<string | null>(null);

  const { data: market, isLoading } = useGetMarket(id!, {
    query: { enabled: !!id, queryKey: getGetMarketQueryKey(id!) },
  });

  const resolveMarket = useResolveMarket({
    mutation: {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      onSuccess: (raw: any) => {
        qc.invalidateQueries({ queryKey: getGetMarketQueryKey(id!) });
        qc.invalidateQueries({ queryKey: getListMarketsQueryKey() });
        setResolvedOutcome(raw.resolvedOutcome ?? outcome);
        if (raw.payout) {
          setPayoutResult(raw.payout);
        } else if (raw.payoutError) {
          setPayoutError(raw.payoutError);
          toast({ title: "Market resolved: payout failed", description: raw.payoutError, variant: "destructive" });
        } else {
          // No positions to pay out (empty market)
          toast({ title: "Market resolved", description: `Outcome: ${raw.resolvedOutcome?.toUpperCase()}` });
          navigate(`/markets/${id}`);
        }
      },
      onError: (err: Error) => {
        toast({ title: "Error resolving market", description: err.message, variant: "destructive" });
      },
    },
  });

  const handleResolve = () => {
    if (!outcome || !resolverAddress.trim()) return;
    resolveMarket.mutate({
      id: id!,
      data: { outcome, resolverAddress: resolverAddress.trim() },
    });
  };

  if (!adminSecret) {
    return (
      <div className="max-w-lg mx-auto mt-16 text-center space-y-4 py-16">
        <div className="flex justify-center">
          <div className="w-14 h-14 rounded-2xl bg-destructive/10 border border-destructive/20 flex items-center justify-center">
            <Lock className="w-7 h-7 text-destructive" />
          </div>
        </div>
        <h2 className="text-xl font-bold">Admin Access Required</h2>
        <p className="text-sm text-muted-foreground">Go to the admin dashboard and unlock it first.</p>
        <Link href="/admin">
          <button className="mt-2 px-5 py-2.5 text-sm font-semibold rounded-xl bg-primary text-black hover:bg-primary/90 transition-colors">
            Go to Admin Dashboard
          </button>
        </Link>
      </div>
    );
  }

  if (isLoading) {
    return <div className="h-64 bg-card border border-border rounded-lg animate-pulse" />;
  }

  if (!market) {
    return (
      <div className="text-center py-16 text-muted-foreground">
        Market not found. <Link href="/"><span className="text-primary cursor-pointer">Back to markets</span></Link>
      </div>
    );
  }

  // Show payout result screen after successful on-chain payout
  if (payoutResult) {
    return (
      <div className="max-w-lg mx-auto space-y-4 py-8">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-full bg-green-500/10 border border-green-500/30 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-7 h-7 text-green-400" />
          </div>
          <h2 className="text-xl font-bold">Resolved & Paid Out</h2>
          <p className="text-sm text-muted-foreground">
            Outcome: <span className="font-bold text-primary">{resolvedOutcome?.toUpperCase()}</span>
          </p>
        </div>

        <div className="border border-green-500/20 rounded-lg bg-green-500/5 p-4 space-y-3 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Winners paid</span>
            <span className="font-semibold">{payoutResult.payoutCount}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Platform fee collected</span>
            <span className="font-mono font-semibold">{formatSats(payoutResult.feeSats)}</span>
          </div>
          <div className="border-t border-border pt-3">
            <div className="text-muted-foreground text-xs mb-1.5">Payout transaction</div>
            <div className="font-mono text-xs text-primary/80 break-all">{payoutResult.txHash}</div>
            <a
              href={`${EXPLORER_BASE}/${payoutResult.txHash}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors mt-1.5"
            >
              View on explorer <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        <Link href={`/markets/${id}`}>
          <button className="w-full bg-primary text-primary-foreground rounded-md py-2.5 text-sm font-semibold hover:bg-primary/90 transition-colors">
            View Market
          </button>
        </Link>
      </div>
    );
  }

  // Show payout error screen (market resolved but sweep failed)
  if (payoutError) {
    return (
      <div className="max-w-lg mx-auto space-y-4 py-8">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-full bg-yellow-500/10 border border-yellow-500/30 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-7 h-7 text-yellow-400" />
          </div>
          <h2 className="text-xl font-bold">Resolved: Payout Failed</h2>
          <p className="text-sm text-muted-foreground">
            Market is marked <span className="font-bold text-primary">{resolvedOutcome?.toUpperCase()}</span> in the DB but the on-chain sweep failed.
          </p>
        </div>
        <div className="border border-yellow-500/20 rounded-lg bg-yellow-500/5 p-3 text-xs font-mono text-muted-foreground break-all">
          {payoutError}
        </div>
        <Link href={`/markets/${id}`}>
          <button className="w-full bg-muted text-foreground rounded-md py-2.5 text-sm font-semibold hover:bg-muted/80 transition-colors">
            Back to Market
          </button>
        </Link>
      </div>
    );
  }

  if (market.status === "resolved") {
    return (
      <div className="max-w-lg mx-auto text-center py-16">
        <CheckCircle2 className="w-12 h-12 text-green-400 mx-auto mb-3" />
        <h2 className="text-lg font-bold mb-2">Already Resolved</h2>
        <p className="text-muted-foreground text-sm">Outcome: <span className="text-primary font-bold">{market.resolvedOutcome?.toUpperCase()}</span></p>
        {(market as any).payoutTxHash && (
          <div className="mt-3 text-xs font-mono text-muted-foreground break-all px-4">
            Payout tx: {(market as any).payoutTxHash}
          </div>
        )}
        <Link href={`/markets/${id}`}>
          <button className="mt-4 bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm font-medium" data-testid="btn-view-market">
            View Market
          </button>
        </Link>
      </div>
    );
  }

  const odds = formatOdds(market.yesPoolSats, market.noPoolSats, 0, market.initialYesOdds ?? 50);

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div className="flex items-center gap-2">
        <Link href={`/markets/${id}`}>
          <button className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors" data-testid="btn-back">
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
        </Link>
      </div>

      <div>
        <h1 className="text-xl font-bold mb-1">Resolve Market</h1>
        <p className="text-sm text-muted-foreground">Select the outcome to settle all positions on this market.</p>
      </div>

      <div className="border border-border rounded-lg bg-card p-4 space-y-3">
        <h2 className="font-semibold text-sm">{market.title}</h2>
        <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
          <div className="bg-green-500/5 border border-green-500/20 rounded-lg p-2.5">
            <div className="text-green-400 font-medium mb-0.5">YES pool</div>
            <div className="font-mono font-bold text-foreground">{formatSats(market.yesPoolSats)}</div>
            <div className="text-muted-foreground">{odds.yes}% chance</div>
          </div>
          <div className="bg-red-500/5 border border-red-500/20 rounded-lg p-2.5">
            <div className="text-red-400 font-medium mb-0.5">NO pool</div>
            <div className="font-mono font-bold text-foreground">{formatSats(market.noPoolSats)}</div>
            <div className="text-muted-foreground">{odds.no}% chance</div>
          </div>
        </div>

        {(() => {
          const total = market.yesPoolSats + market.noPoolSats;
          const fee = Math.floor(total * 0.02);
          const winnerPool = total - fee;
          return (
            <div className="rounded-lg bg-muted/40 border border-border p-3 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total pool</span>
                <span className="font-mono font-semibold">{formatSats(total)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Platform fee (2%)</span>
                <span className="font-mono text-orange-400">−{formatSats(fee)}</span>
              </div>
              <div className="border-t border-border pt-1.5 flex justify-between font-semibold">
                <span>Winner pool after fee</span>
                <span className="font-mono text-primary">{formatSats(winnerPool)}</span>
              </div>
            </div>
          );
        })()}

        <div className="text-xs text-muted-foreground border-t border-border pt-2">{market.resolutionCriteria}</div>
      </div>

      <div className="border border-yellow-500/20 rounded-lg bg-yellow-500/5 p-3 flex items-start gap-2">
        <AlertTriangle className="w-4 h-4 text-yellow-400 mt-0.5 flex-shrink-0" />
        <p className="text-xs text-muted-foreground">
          Resolving is irreversible. Funds will be redistributed to winners via the CashScript contract.
        </p>
      </div>

      <div className="border border-border rounded-lg bg-card p-4 space-y-4">
        <div className="text-sm font-semibold">Select Outcome</div>

        <div className="grid grid-cols-2 gap-3">
          <button
            data-testid="btn-outcome-yes"
            onClick={() => setOutcome("yes")}
            className={`py-4 rounded-lg border-2 font-bold transition-all flex flex-col items-center gap-1 ${
              outcome === "yes"
                ? "bg-green-500/20 border-green-500 text-green-400"
                : "bg-muted border-border text-muted-foreground hover:border-green-500/50"
            }`}
          >
            <CheckCircle2 className="w-6 h-6" />
            <span className="text-lg">YES</span>
            <span className="text-xs font-normal">{market.outcomeYes}</span>
          </button>
          <button
            data-testid="btn-outcome-no"
            onClick={() => setOutcome("no")}
            className={`py-4 rounded-lg border-2 font-bold transition-all flex flex-col items-center gap-1 ${
              outcome === "no"
                ? "bg-red-500/20 border-red-500 text-red-400"
                : "bg-muted border-border text-muted-foreground hover:border-red-500/50"
            }`}
          >
            <XCircle className="w-6 h-6" />
            <span className="text-lg">NO</span>
            <span className="text-xs font-normal">{market.outcomeNo}</span>
          </button>
        </div>

        <div>
          <label className="text-xs text-muted-foreground block mb-1.5">Your BCH Address (Resolver)</label>
          <input
            value={resolverAddress}
            onChange={(e) => setResolverAddress(e.target.value)}
            data-testid="input-resolver-address"
            className="w-full bg-muted border border-border rounded-md px-3 py-2 text-sm font-mono focus:outline-none focus:border-primary/60 placeholder-muted-foreground"
            placeholder="bitcoincash:q..."
          />
        </div>

        <button
          data-testid="btn-confirm-resolve"
          disabled={!outcome || !resolverAddress.trim() || resolveMarket.isPending}
          onClick={handleResolve}
          className="w-full bg-primary text-primary-foreground rounded-md py-3 text-sm font-semibold hover:bg-primary/90 transition-colors disabled:opacity-40"
        >
          {resolveMarket.isPending ? "Resolving..." : `Confirm: ${outcome ? outcome.toUpperCase() : "Select outcome"}`}
        </button>
      </div>
    </div>
  );
}
