import React, { useState } from "react";
import { Link } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod/v4";
import {
  BarChart2, Users, TrendingUp, Flame, CheckCircle2, Clock,
  ArrowLeft, Shield, Plus, Lock, AlertCircle, Loader2, CalendarDays, KeyRound,
  PieChart as PieIcon, XCircle, Filter, ChevronDown, ChevronUp, RefreshCw,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from "recharts";
import {
  useListMarkets,
  useGetStats,
  useGetRecentActivity,
  useResolveMarket,
  useRetryMarketPayout,
  useCreateMarket,
  getListMarketsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useWallet } from "@/contexts/WalletContext";
import { useAdmin } from "@/contexts/AdminContext";
import { formatSats, formatOdds, timeLeft } from "@/lib/utils";

const PLATFORM_FEE = 0.02;
const ADMIN_ADDRESS = (import.meta.env.VITE_ADMIN_BCH_ADDRESS as string | undefined)?.trim() || "";

const CATEGORIES = ["Crypto Price", "Politics", "Sports", "Science", "Entertainment", "Development", "Regulation", "Other"];

const createMarketSchema = z.object({
  title: z.string().min(10, "At least 10 characters").max(200),
  description: z.string().min(20, "At least 20 characters"),
  category: z.string().min(1, "Select a category"),
  outcomeYes: z.string().min(1, "Required").max(60),
  outcomeNo: z.string().min(1, "Required").max(60),
  resolutionCriteria: z.string().min(10, "Describe how this resolves"),
  expiresAt: z.string().min(1, "Set an expiry date"),
  initialYesOdds: z.coerce.number().int().min(1).max(99).default(50),
  pricePerShareBch: z.coerce.number().min(0.00000546, "Min 546 sats").max(0.1, "Max 0.1 BCH").default(0.001),
});

type CreateMarketForm = z.infer<typeof createMarketSchema>;

function AdminGate({ children }: { children: React.ReactNode }) {
  const { address, isConnected, startConnect } = useWallet();
  const { adminSecret, setAdminSecret } = useAdmin();
  const [secretInput, setSecretInput] = useState("");
  const [secretError, setSecretError] = useState("");

  // Step 1: wallet not configured
  if (!ADMIN_ADDRESS) {
    return (
      <div className="max-w-lg mx-auto mt-16 text-center space-y-5">
        <div className="flex justify-center">
          <div className="w-14 h-14 rounded-2xl bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center">
            <AlertCircle className="w-7 h-7 text-yellow-400" />
          </div>
        </div>
        <div>
          <h2 className="text-xl font-bold mb-2">Admin not configured</h2>
          <p className="text-sm text-muted-foreground">
            Set <code className="text-primary bg-muted px-1.5 py-0.5 rounded font-mono text-xs">VITE_ADMIN_BCH_ADDRESS</code> in your environment.
          </p>
        </div>
      </div>
    );
  }

  // Step 2: wallet not connected
  if (!isConnected || !address) {
    return (
      <div className="max-w-lg mx-auto mt-16 text-center space-y-5">
        <div className="flex justify-center">
          <div className="w-14 h-14 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center">
            <Lock className="w-7 h-7 text-primary" />
          </div>
        </div>
        <div>
          <h2 className="text-xl font-bold mb-2">Admin Access</h2>
          <p className="text-sm text-muted-foreground">Connect your admin wallet to access the dashboard.</p>
        </div>
        <button
          onClick={() => startConnect("walletconnect")}
          className="px-5 py-2.5 text-sm font-semibold rounded-xl bg-primary text-black hover:bg-primary/90 transition-colors"
        >
          Connect Wallet
        </button>
      </div>
    );
  }

  // Step 3: wrong wallet
  const normalizedConnected = address.replace(/^(bitcoincash:|bchtest:)/, "");
  const normalizedAdmin = ADMIN_ADDRESS.replace(/^(bitcoincash:|bchtest:)/, "");
  if (normalizedConnected !== normalizedAdmin) {
    return (
      <div className="max-w-lg mx-auto mt-16 text-center space-y-5">
        <div className="flex justify-center">
          <div className="w-14 h-14 rounded-2xl bg-destructive/10 border border-destructive/20 flex items-center justify-center">
            <Lock className="w-7 h-7 text-destructive" />
          </div>
        </div>
        <div>
          <h2 className="text-xl font-bold mb-2">Access Denied</h2>
          <p className="text-sm text-muted-foreground">The connected wallet is not the admin address.</p>
        </div>
        <div className="font-mono text-xs text-muted-foreground bg-muted/40 rounded-lg px-3 py-2 break-all">{address}</div>
      </div>
    );
  }

  // Step 4: admin secret not entered
  if (!adminSecret) {
    return (
      <div className="max-w-sm mx-auto mt-16 space-y-5">
        <div className="flex justify-center">
          <div className="w-14 h-14 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center">
            <KeyRound className="w-7 h-7 text-primary" />
          </div>
        </div>
        <div className="text-center">
          <h2 className="text-xl font-bold mb-1">Admin Secret</h2>
          <p className="text-sm text-muted-foreground">Enter the server-side ADMIN_SECRET to authorize admin actions.</p>
        </div>
        <div className="space-y-2">
          <input
            type="password"
            value={secretInput}
            onChange={(e) => { setSecretInput(e.target.value); setSecretError(""); }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && secretInput.trim()) {
                setAdminSecret(secretInput.trim());
              }
            }}
            placeholder="Paste ADMIN_SECRET here…"
            className="w-full bg-muted border border-border rounded-lg px-3 py-2.5 text-sm font-mono focus:outline-none focus:border-primary/60"
          />
          {secretError && <p className="text-xs text-destructive">{secretError}</p>}
          <button
            onClick={() => {
              if (!secretInput.trim()) { setSecretError("Secret cannot be empty"); return; }
              setAdminSecret(secretInput.trim());
            }}
            className="w-full px-4 py-2.5 text-sm font-semibold rounded-xl bg-primary text-black hover:bg-primary/90 transition-colors"
          >
            Unlock Dashboard
          </button>
        </div>
        <p className="text-xs text-center text-muted-foreground">
          The secret is stored in session memory only. It clears when you close the tab.
        </p>
      </div>
    );
  }

  return <>{children}</>;
}

function CreateMarketTab() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { address } = useWallet();
  const { adminSecret } = useAdmin();
  const [logoFile, setLogoFile] = useState<File | null>(null);

  const createMarket = useCreateMarket({
    mutation: {
      onSuccess: (m) => {
        qc.invalidateQueries({ queryKey: getListMarketsQueryKey() });
        toast({ title: "Market created", description: m.title });
        form.reset();
      },
      onError: (e) => {
        toast({ title: "Failed to create market", description: String(e), variant: "destructive" });
      },
    },
  });

  const form = useForm<CreateMarketForm>({
    resolver: zodResolver(createMarketSchema) as any,
    defaultValues: {
      title: "",
      description: "",
      category: "",
      outcomeYes: "Yes",
      outcomeNo: "No",
      resolutionCriteria: "",
      expiresAt: "",
      initialYesOdds: 50,
      pricePerShareBch: 0.001,
    },
  });

  const watchedYesOdds = form.watch("initialYesOdds") ?? 50;
  const watchedPriceBch = form.watch("pricePerShareBch") ?? 0.001;

  const onSubmit = async (data: CreateMarketForm) => {
    const pricePerShareSats = Math.round(data.pricePerShareBch * 1e8);

    let logoUrl: string | null = null;
    if (logoFile) {
      if (!adminSecret) {
        toast({ title: "Missing admin secret", description: "Unlock the dashboard first.", variant: "destructive" });
        return;
      }
      try {
        const resp = await fetch("/api/uploads/market-logo", {
          method: "POST",
          headers: {
            "Content-Type": logoFile.type || "application/octet-stream",
            Authorization: `Bearer ${adminSecret}`,
          },
          body: await logoFile.arrayBuffer(),
        });

        if (!resp.ok) {
          const txt = await resp.text().catch(() => "");
          throw new Error(txt || `Upload failed (${resp.status})`);
        }

        const json = await resp.json();
        logoUrl = typeof json?.url === "string" ? json.url : null;
      } catch (e: any) {
        toast({ title: "Logo upload failed", description: String(e?.message ?? e), variant: "destructive" });
        return;
      }
    }

    createMarket.mutate({
      data: {
        ...data,
        ...(logoUrl ? ({ logoUrl } as any) : {}),
        expiresAt: new Date(data.expiresAt).toISOString(),
        creatorAddress: address ?? "admin",
        initialYesOdds: data.initialYesOdds,
        pricePerShareSats,
      },
    });
  };

  const minDate = new Date();
  minDate.setDate(minDate.getDate() + 1);
  const minDateStr = minDate.toISOString().slice(0, 16);

  return (
    <form onSubmit={(form.handleSubmit(onSubmit) as any)} className="space-y-5 max-w-2xl">
      <div className="border border-border rounded-xl bg-card p-5 space-y-4">
        <div className="text-sm font-semibold border-b border-border pb-3 flex items-center gap-2">
          <Plus className="w-4 h-4 text-primary" /> New Market
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">Question / Title</label>
          <input
            {...form.register("title")}
            placeholder="Will BCH reach $1000 by end of 2025?"
            className="w-full bg-muted/40 border border-border rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-1 focus:ring-primary"
          />
          {form.formState.errors.title && (
            <p className="text-xs text-destructive">{form.formState.errors.title.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">Market logo (optional)</label>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setLogoFile(e.target.files?.[0] ?? null)}
            className="w-full bg-muted/40 border border-border rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-primary"
          />
          {logoFile && (
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span className="font-mono truncate">{logoFile.name}</span>
              <button
                type="button"
                onClick={() => setLogoFile(null)}
                className="text-xs hover:text-foreground transition-colors"
              >
                Remove
              </button>
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">Description</label>
          <textarea
            {...form.register("description")}
            rows={3}
            placeholder="e.g. Bitcoin Cash has broken above $500 in previous bull cycles. This market tracks whether BCH will reach the $1,000 milestone before the end of 2025. Price data sourced from CoinGecko."
            className="w-full bg-muted/40 border border-border rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-1 focus:ring-primary resize-none"
          />
          {form.formState.errors.description && (
            <p className="text-xs text-destructive">{form.formState.errors.description.message}</p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">YES outcome label</label>
            <input
              {...form.register("outcomeYes")}
              placeholder="Yes"
              className="w-full bg-muted/40 border border-border rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-1 focus:ring-primary"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">NO outcome label</label>
            <input
              {...form.register("outcomeNo")}
              placeholder="No"
              className="w-full bg-muted/40 border border-border rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-1 focus:ring-primary"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">Price per share (BCH)</label>
          <div className="flex items-center gap-2">
            <input
              type="number"
              {...form.register("pricePerShareBch")}
              step="any"
              min="0.00000546"
              placeholder="0.001"
              className="w-full bg-muted/40 border border-border rounded-lg px-3 py-2.5 text-sm font-mono outline-none focus:ring-1 focus:ring-primary"
            />
            <span className="text-xs text-muted-foreground whitespace-nowrap shrink-0">
              = {Math.round(watchedPriceBch * 1e8).toLocaleString()} sats
            </span>
          </div>
          {form.formState.errors.pricePerShareBch && (
            <p className="text-xs text-destructive">{form.formState.errors.pricePerShareBch.message}</p>
          )}
          <p className="text-xs text-muted-foreground">
            Cost for 1 share. e.g. 0.001 BCH = 100,000 sats. All participants pay this flat price per share regardless of odds.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Category</label>
            <select
              {...form.register("category")}
              className="w-full bg-muted/40 border border-border rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-1 focus:ring-primary"
            >
              <option value="">Select category</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            {form.formState.errors.category && (
              <p className="text-xs text-destructive">{form.formState.errors.category.message}</p>
            )}
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground flex items-center gap-1">
              <CalendarDays className="w-3.5 h-3.5" /> Expires at
            </label>
            <input
              type="datetime-local"
              {...form.register("expiresAt")}
              min={minDateStr}
              className="w-full bg-muted/40 border border-border rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-1 focus:ring-primary"
            />
            {form.formState.errors.expiresAt && (
              <p className="text-xs text-destructive">{form.formState.errors.expiresAt.message}</p>
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">Resolution Criteria</label>
          <textarea
            {...form.register("resolutionCriteria")}
            rows={2}
            placeholder="e.g. Resolves YES if the BCH/USD closing price on CoinGecko exceeds $1,000 at any point before expiry. Resolves NO if the price never reaches $1,000. In case of exchange discrepancies, CoinGecko is the primary source."
            className="w-full bg-muted/40 border border-border rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-1 focus:ring-primary resize-none"
          />
          {form.formState.errors.resolutionCriteria && (
            <p className="text-xs text-destructive">{form.formState.errors.resolutionCriteria.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-muted-foreground">Initial YES Probability</label>
            <div className="flex items-center gap-2 text-xs font-mono">
              <span className="text-green-400 font-semibold">{watchedYesOdds}% YES</span>
              <span className="text-muted-foreground">/</span>
              <span className="text-red-400 font-semibold">{100 - watchedYesOdds}% NO</span>
            </div>
          </div>
          <input
            type="range"
            {...form.register("initialYesOdds")}
            min={1}
            max={99}
            step={1}
            className="w-full accent-primary cursor-pointer"
          />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>1% (very unlikely)</span>
            <span>50% (even)</span>
            <span>99% (very likely)</span>
          </div>
          <p className="text-xs text-muted-foreground">
            Displayed odds before any positions are taken. Once positions come in, odds shift based on actual pool sizes.
          </p>
        </div>
      </div>

      <button
        type="submit"
        disabled={createMarket.isPending}
        className="flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl bg-primary text-black hover:bg-primary/90 transition-colors disabled:opacity-60"
      >
        {createMarket.isPending ? (
          <><Loader2 className="w-4 h-4 animate-spin" /> Creating market…</>
        ) : (
          <><Plus className="w-4 h-4" /> Create Market</>
        )}
      </button>
    </form>
  );
}

export default function AdminPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { adminSecret } = useAdmin();
  const [activeTab, setActiveTab] = useState<"overview" | "markets" | "analytics" | "create">("overview");
  const [marketFilter, setMarketFilter] = useState<"all" | "needs_resolution" | "open" | "resolved" | "cancelled" | "payout_failed">("all");
  const [expandedMarket, setExpandedMarket] = useState<string | null>(null);
  const [confirmResolve, setConfirmResolve] = useState<{ id: string; outcome: "yes" | "no" } | null>(null);

  const { data: stats } = useGetStats();
  const { data: allMarkets } = useListMarkets({ limit: 100 });
  const { data: activity } = useGetRecentActivity({ limit: 20 });

  const resolveMarket = useResolveMarket({
    request: {
      headers: { Authorization: adminSecret ? `Bearer ${adminSecret}` : "" },
    },
    mutation: {
      onSuccess: (m) => {
        qc.invalidateQueries({ queryKey: getListMarketsQueryKey() });
        setConfirmResolve(null);
        setExpandedMarket(null);
        toast({ title: "Market resolved!", description: `Outcome: ${m.resolvedOutcome?.toUpperCase()}` });
      },
      onError: (e) => {
        toast({ title: "Resolution failed", description: String(e), variant: "destructive" });
      },
    },
  });

  const retryPayout = useRetryMarketPayout({
    request: {
      headers: { Authorization: adminSecret ? `Bearer ${adminSecret}` : "" },
    },
    mutation: {
      onSuccess: (data) => {
        qc.invalidateQueries({ queryKey: getListMarketsQueryKey() });
        setExpandedMarket(null);
        toast({
          title: "Payout successful!",
          description: `Sent to ${data.payoutCount} winner${data.payoutCount !== 1 ? "s" : ""} · tx: ${data.txHash.slice(0, 14)}…`,
        });
      },
      onError: (e) => {
        toast({ title: "Payout retry failed", description: String(e), variant: "destructive" });
      },
    },
  });

  const markets = allMarkets?.markets ?? [];

  const totalFeesSats = markets
    .filter((m) => m.status === "resolved")
    .reduce((acc, m) => acc + Math.floor((m.totalVolumeSats ?? 0) * PLATFORM_FEE), 0);

  return (
    <AdminGate>
      <div className="space-y-6 max-w-6xl mx-auto">
        <div className="flex items-center gap-3">
          <Link href="/">
            <button className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
              <ArrowLeft className="w-4 h-4" /> Markets
            </button>
          </Link>
          <span className="text-muted-foreground">/</span>
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Shield className="w-4 h-4 text-primary" />
            Admin Dashboard
          </div>
        </div>

        {stats && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: "Total Markets", value: String(stats.totalMarkets), sub: `${stats.openMarkets} open`, icon: BarChart2, color: "text-blue-400" },
              { label: "Total Volume", value: formatSats(stats.totalVolumeSats), sub: `${stats.totalPositions} trades`, icon: TrendingUp, color: "text-primary" },
              { label: "Participants", value: String(stats.uniqueParticipants), sub: "unique wallets", icon: Users, color: "text-purple-400" },
              { label: "Platform Fees", value: formatSats(totalFeesSats), sub: "2% on resolved", icon: Flame, color: "text-orange-400" },
            ].map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.label} className="border border-border rounded-xl bg-card px-4 py-3">
                  <div className={`flex items-center gap-1.5 text-xs mb-1 ${s.color}`}>
                    <Icon className="w-3.5 h-3.5" />
                    <span className="text-muted-foreground">{s.label}</span>
                  </div>
                  <div className="font-mono font-bold text-base">{s.value}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{s.sub}</div>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex items-center gap-1 border-b border-border">
          {(["overview", "markets", "analytics", "create"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2.5 text-sm font-medium capitalize border-b-2 transition-colors -mb-px ${
                activeTab === tab
                  ? "border-primary text-foreground font-semibold"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab === "create" ? (
                <span className="flex items-center gap-1.5"><Plus className="w-3.5 h-3.5" />Create Market</span>
              ) : tab === "analytics" ? (
                <span className="flex items-center gap-1.5"><PieIcon className="w-3.5 h-3.5" />Analytics</span>
              ) : tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        {activeTab === "overview" && (
          <div className="grid lg:grid-cols-2 gap-5">
            <div className="border border-border rounded-xl bg-card p-4">
              <div className="text-sm font-semibold mb-3">Recent Activity</div>
              <div className="space-y-1">
                {activity?.events.length === 0 && (
                  <div className="text-xs text-muted-foreground py-4 text-center">No activity yet</div>
                )}
                {activity?.events.map((e) => (
                  <div key={e.id} className="flex items-start gap-3 py-2.5 border-b border-border/50 last:border-0">
                    <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                      e.type === "market_created" ? "bg-blue-400" :
                      e.type === "position_placed" ? "bg-primary" : "bg-yellow-400"
                    }`} />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-medium line-clamp-1">{e.marketTitle}</div>
                      <div className="text-xs text-muted-foreground font-mono mt-0.5">
                        {e.type === "position_placed" && e.walletAddress
                          ? `${e.walletAddress.slice(12, 22)}… traded ${e.side?.toUpperCase()}${e.amountSats ? ` · ${formatSats(e.amountSats)}` : ""}`
                          : e.type === "market_created" ? "Market created"
                          : "Market resolved"}
                      </div>
                    </div>
                    <div className="text-xs text-muted-foreground shrink-0">
                      {new Date(e.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="border border-border rounded-xl bg-card p-4">
              <div className="text-sm font-semibold mb-3">Fee Breakdown by Market</div>
              <div className="space-y-1">
                {markets.filter((m) => m.status === "resolved").map((m) => {
                  const fee = Math.floor((m.totalVolumeSats ?? 0) * PLATFORM_FEE);
                  return (
                    <div key={m.id} className="flex items-center gap-3 py-2 border-b border-border/50 last:border-0">
                      <span className={`text-xs font-bold px-1.5 py-0.5 rounded ${m.resolvedOutcome === "yes" ? "bg-green-500/10 text-green-400" : "bg-red-500/10 text-red-400"}`}>
                        {m.resolvedOutcome?.toUpperCase()}
                      </span>
                      <div className="flex-1 min-w-0 text-xs line-clamp-1">{m.title}</div>
                      <div className="text-xs font-mono text-primary shrink-0">{formatSats(fee)}</div>
                    </div>
                  );
                })}
                {markets.filter((m) => m.status === "resolved").length === 0 && (
                  <div className="text-xs text-muted-foreground py-4 text-center">No resolved markets yet</div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === "markets" && (() => {
          const needsResolution = markets.filter(
            (m) => m.status === "open" && new Date(m.expiresAt) <= new Date()
          );
          const payoutFailed = markets.filter(
            (m) => m.status === "resolved" && !m.payoutTxHash
          );
          const filtered = markets.filter((m) => {
            if (marketFilter === "all") return true;
            if (marketFilter === "needs_resolution") return m.status === "open" && new Date(m.expiresAt) <= new Date();
            if (marketFilter === "open") return m.status === "open" && new Date(m.expiresAt) > new Date();
            if (marketFilter === "resolved") return m.status === "resolved";
            if (marketFilter === "cancelled") return m.status === "cancelled";
            if (marketFilter === "payout_failed") return m.status === "resolved" && !m.payoutTxHash;
            return true;
          });

          const filterOptions: { key: typeof marketFilter; label: string; count: number }[] = [
            { key: "all", label: "All", count: markets.length },
            { key: "needs_resolution", label: "Needs Resolution", count: needsResolution.length },
            { key: "open", label: "Open", count: markets.filter((m) => m.status === "open" && new Date(m.expiresAt) > new Date()).length },
            { key: "resolved", label: "Resolved", count: markets.filter((m) => m.status === "resolved").length },
            { key: "payout_failed", label: "Payout Failed", count: payoutFailed.length },
            { key: "cancelled", label: "Cancelled", count: markets.filter((m) => m.status === "cancelled").length },
          ];

          return (
            <div className="space-y-4">
              {payoutFailed.length > 0 && (
                <div className="border border-red-500/30 bg-red-500/5 rounded-xl p-3 flex items-center gap-3">
                  <RefreshCw className="w-4 h-4 text-red-400 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <span className="text-sm text-red-400 font-medium">
                      {payoutFailed.length} resolved market{payoutFailed.length > 1 ? "s" : ""} with no payout broadcast. Winners are waiting.
                    </span>
                    <p className="text-xs text-red-400/70 mt-0.5">
                      The market was marked resolved but the on-chain sweep failed. Retry to broadcast now.
                    </p>
                  </div>
                  <button
                    onClick={() => setMarketFilter("payout_failed")}
                    className="ml-auto text-xs text-red-400 hover:underline shrink-0"
                  >
                    View →
                  </button>
                </div>
              )}

              {needsResolution.length > 0 && (
                <div className="border border-yellow-500/30 bg-yellow-500/5 rounded-xl p-3 flex items-center gap-3">
                  <AlertCircle className="w-4 h-4 text-yellow-400 shrink-0" />
                  <span className="text-sm text-yellow-400 font-medium">
                    {needsResolution.length} market{needsResolution.length > 1 ? "s" : ""} expired and waiting for resolution
                  </span>
                  <button
                    onClick={() => setMarketFilter("needs_resolution")}
                    className="ml-auto text-xs text-yellow-400 hover:underline shrink-0"
                  >
                    View →
                  </button>
                </div>
              )}

              <div className="flex items-center gap-2 flex-wrap">
                <Filter className="w-3.5 h-3.5 text-muted-foreground" />
                {filterOptions.map((f) => (
                  <button
                    key={f.key}
                    onClick={() => setMarketFilter(f.key)}
                    className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-colors border ${
                      marketFilter === f.key
                        ? f.key === "needs_resolution"
                          ? "bg-yellow-500/10 text-yellow-400 border-yellow-500/30"
                          : f.key === "payout_failed"
                          ? "bg-red-500/10 text-red-400 border-red-500/30"
                          : "bg-primary/10 text-primary border-primary/30"
                        : f.key === "payout_failed" && f.count > 0
                        ? "border-red-500/30 text-red-400 hover:bg-red-500/10"
                        : "border-border text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {f.key === "payout_failed" && f.count > 0 && <RefreshCw className="w-3 h-3" />}
                    {f.label}
                    <span className="opacity-70">{f.count}</span>
                  </button>
                ))}
              </div>

              {markets.length === 0 && (
                <div className="border border-dashed border-border rounded-xl p-10 text-center">
                  <p className="text-sm text-muted-foreground mb-3">No markets yet.</p>
                  <button
                    onClick={() => setActiveTab("create")}
                    className="text-sm text-primary hover:underline flex items-center gap-1 mx-auto"
                  >
                    <Plus className="w-4 h-4" /> Create your first market
                  </button>
                </div>
              )}

              <div className="space-y-3">
                {filtered.map((m) => {
                  const odds = formatOdds(m.yesPoolSats, m.noPoolSats, 0, m.initialYesOdds ?? 50);
                  const isOpen = m.status === "open" && new Date(m.expiresAt) > new Date();
                  const isExpired = m.status === "open" && new Date(m.expiresAt) <= new Date();
                  const canResolve = isOpen || isExpired;
                  const canRetry = m.status === "resolved" && !m.payoutTxHash;
                  const isExpanded = expandedMarket === m.id;
                  const isConfirming = confirmResolve?.id === m.id;
                  const isResolvingThis = resolveMarket.isPending && isConfirming;
                  const isRetryingThis = retryPayout.isPending && retryPayout.variables?.id === m.id;

                  return (
                    <div
                      key={m.id}
                      className={`border rounded-xl bg-card overflow-hidden transition-all ${
                        isExpired ? "border-yellow-500/40" : "border-border"
                      }`}
                    >
                      <div className="px-4 py-3">
                        <div className="flex items-start gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                              <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">{m.category}</span>
                              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                                canRetry
                                  ? "bg-orange-500/10 text-orange-400"
                                  : m.status === "resolved"
                                  ? m.resolvedOutcome === "yes"
                                    ? "bg-green-500/10 text-green-400"
                                    : "bg-red-500/10 text-red-400"
                                  : m.status === "cancelled"
                                  ? "bg-muted text-muted-foreground"
                                  : isExpired
                                  ? "bg-yellow-500/10 text-yellow-400"
                                  : "bg-primary/10 text-primary"
                              }`}>
                                {canRetry
                                  ? `⚠ Payout Failed · ${m.resolvedOutcome?.toUpperCase()}`
                                  : m.status === "resolved"
                                  ? `✓ Resolved ${m.resolvedOutcome?.toUpperCase()}`
                                  : m.status === "cancelled"
                                  ? "Cancelled"
                                  : isExpired
                                  ? "⚠ Needs Resolution"
                                  : "Open"}
                              </span>
                            </div>
                            <Link href={`/markets/${m.id}`}>
                              <div className="text-sm font-semibold hover:text-primary cursor-pointer transition-colors">{m.title}</div>
                            </Link>
                            <div className="flex items-center gap-3 mt-1.5 text-xs text-muted-foreground font-mono">
                              <span>{formatSats(m.totalVolumeSats)}</span>
                              <span>{m.positionCount ?? 0} trades</span>
                              <span className="flex items-center gap-0.5">
                                <Clock className="w-3 h-3" />
                                {timeLeft(m.expiresAt)}
                              </span>
                              <span className="font-bold text-foreground">{odds.yes}% YES</span>
                            </div>
                          </div>

                          {canResolve && (
                            <button
                              onClick={() => {
                                setExpandedMarket(isExpanded ? null : m.id);
                                setConfirmResolve(null);
                              }}
                              className={`flex items-center gap-1.5 shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                                isExpanded
                                  ? "bg-muted border-border text-muted-foreground"
                                  : isExpired
                                  ? "bg-yellow-500/10 border-yellow-500/30 text-yellow-400 hover:bg-yellow-500/20"
                                  : "bg-primary/10 border-primary/30 text-primary hover:bg-primary/20"
                              }`}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Resolve
                              {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                            </button>
                          )}

                          {canRetry && (
                            <button
                              onClick={() => setExpandedMarket(isExpanded ? null : m.id)}
                              disabled={isRetryingThis}
                              className={`flex items-center gap-1.5 shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                                isExpanded
                                  ? "bg-muted border-border text-muted-foreground"
                                  : "bg-orange-500/10 border-orange-500/30 text-orange-400 hover:bg-orange-500/20"
                              }`}
                            >
                              <RefreshCw className={`w-3.5 h-3.5 ${isRetryingThis ? "animate-spin" : ""}`} />
                              Retry Payout
                              {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                            </button>
                          )}
                        </div>

                        {(isOpen || m.status === "resolved") && (
                          <div className="mt-2.5">
                            <div className="h-1.5 rounded-full bg-muted overflow-hidden flex">
                              <div className="h-full bg-green-500/70 rounded-full transition-all" style={{ width: `${odds.yes}%` }} />
                            </div>
                            <div className="flex justify-between text-xs text-muted-foreground mt-0.5">
                              <span className="text-green-400">{formatSats(m.yesPoolSats ?? 0)} YES</span>
                              <span className="text-red-400">{formatSats(m.noPoolSats ?? 0)} NO</span>
                            </div>
                          </div>
                        )}
                      </div>

                      {isExpanded && canResolve && (
                        <div className="border-t border-border bg-muted/30 px-4 py-4 space-y-3">
                          <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Resolve Market
                          </div>
                          <p className="text-sm font-medium">{m.title}</p>
                          <p className="text-xs text-muted-foreground">
                            Choose the correct outcome. This will trigger on-chain payouts to winning positions (98% of pool). This action cannot be undone.
                          </p>

                          {!isConfirming ? (
                            <div className="grid grid-cols-2 gap-3">
                              <button
                                onClick={() => setConfirmResolve({ id: m.id, outcome: "yes" })}
                                className="flex items-center justify-center gap-2 py-3 rounded-xl bg-green-500/10 border border-green-500/30 text-green-400 font-bold text-sm hover:bg-green-500/20 transition-colors"
                              >
                                <CheckCircle2 className="w-4 h-4" />
                                YES wins
                              </button>
                              <button
                                onClick={() => setConfirmResolve({ id: m.id, outcome: "no" })}
                                className="flex items-center justify-center gap-2 py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 font-bold text-sm hover:bg-red-500/20 transition-colors"
                              >
                                <XCircle className="w-4 h-4" />
                                NO wins
                              </button>
                            </div>
                          ) : (
                            <div className="space-y-3">
                              <div className={`rounded-xl p-3 border text-sm font-semibold text-center ${
                                confirmResolve.outcome === "yes"
                                  ? "bg-green-500/10 border-green-500/30 text-green-400"
                                  : "bg-red-500/10 border-red-500/30 text-red-400"
                              }`}>
                                Confirm: <span className="uppercase">{confirmResolve.outcome}</span> wins, paying out {formatSats(
                                  confirmResolve.outcome === "yes" ? (m.totalVolumeSats ?? 0) * 0.98 : (m.totalVolumeSats ?? 0) * 0.98
                                )} to winners
                              </div>
                              <div className="grid grid-cols-2 gap-2">
                                <button
                                  onClick={() => setConfirmResolve(null)}
                                  disabled={isResolvingThis}
                                  className="py-2 rounded-lg border border-border text-sm text-muted-foreground hover:text-foreground transition-colors"
                                >
                                  Cancel
                                </button>
                                <button
                                  onClick={() => resolveMarket.mutate({
                                    id: m.id,
                                    data: { outcome: confirmResolve.outcome, resolverAddress: "admin" },
                                  })}
                                  disabled={isResolvingThis}
                                  className={`py-2 rounded-lg text-sm font-bold flex items-center justify-center gap-2 transition-colors ${
                                    confirmResolve.outcome === "yes"
                                      ? "bg-green-500 text-white hover:bg-green-600"
                                      : "bg-red-500 text-white hover:bg-red-600"
                                  }`}
                                >
                                  {isResolvingThis ? (
                                    <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Resolving…</>
                                  ) : (
                                    <>Confirm {confirmResolve.outcome.toUpperCase()} wins</>
                                  )}
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {isExpanded && canRetry && (
                        <div className="border-t border-orange-500/20 bg-orange-500/5 px-4 py-4 space-y-3">
                          <div className="text-xs font-semibold text-orange-400 uppercase tracking-wider flex items-center gap-2">
                            <RefreshCw className="w-3.5 h-3.5" />
                            Retry On-Chain Payout
                          </div>
                          <p className="text-sm font-medium">{m.title}</p>
                          <div className="bg-muted/40 rounded-lg px-3 py-2.5 space-y-1 text-xs text-muted-foreground">
                            <div className="flex justify-between">
                              <span>Resolved outcome</span>
                              <span className={`font-bold ${m.resolvedOutcome === "yes" ? "text-green-400" : "text-red-400"}`}>
                                {m.resolvedOutcome?.toUpperCase()}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span>Pool to distribute</span>
                              <span className="font-mono text-foreground">{formatSats((m.totalVolumeSats ?? 0) * 0.98)} (98%)</span>
                            </div>
                          </div>
                          <p className="text-xs text-orange-400/80">
                            The market was resolved but the payout transaction failed to broadcast. This will re-derive the admin key and attempt the on-chain sweep again. The outcome cannot be changed.
                          </p>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              onClick={() => setExpandedMarket(null)}
                              disabled={isRetryingThis}
                              className="py-2 rounded-lg border border-border text-sm text-muted-foreground hover:text-foreground transition-colors"
                            >
                              Cancel
                            </button>
                            <button
                              onClick={() => retryPayout.mutate({ id: m.id })}
                              disabled={isRetryingThis}
                              className="py-2 rounded-lg text-sm font-bold flex items-center justify-center gap-2 bg-orange-500 text-white hover:bg-orange-600 transition-colors disabled:opacity-60"
                            >
                              {isRetryingThis ? (
                                <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Broadcasting…</>
                              ) : (
                                <><RefreshCw className="w-3.5 h-3.5" /> Retry Payout</>
                              )}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
                {filtered.length === 0 && markets.length > 0 && (
                  <div className="border border-border rounded-xl p-8 text-center text-sm text-muted-foreground">
                    No markets match this filter.
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {activeTab === "analytics" && (() => {
          const CHART_COLORS = ["#22c55e", "#3b82f6", "#a855f7", "#f59e0b", "#ef4444", "#06b6d4", "#84cc16", "#f97316"];

          // Top markets by volume
          const topByVolume = [...markets]
            .sort((a, b) => (b.totalVolumeSats ?? 0) - (a.totalVolumeSats ?? 0))
            .slice(0, 8)
            .map((m) => ({
              name: m.title.length > 28 ? m.title.slice(0, 26) + "…" : m.title,
              volume: parseFloat(((m.totalVolumeSats ?? 0) / 1e8).toFixed(6)),
              positions: (m as any).totalPositions ?? 0,
            }));

          // Volume by category
          const catMap: Record<string, number> = {};
          markets.forEach((m) => {
            const cat = m.category || "Other";
            catMap[cat] = (catMap[cat] ?? 0) + (m.totalVolumeSats ?? 0);
          });
          const catData = Object.entries(catMap)
            .sort((a, b) => b[1] - a[1])
            .map(([name, sats]) => ({ name, value: parseFloat((sats / 1e8).toFixed(6)) }));

          // Market status
          const open = markets.filter((m) => m.status === "open").length;
          const resolved = markets.filter((m) => m.status === "resolved").length;
          const cancelled = markets.filter((m) => m.status === "cancelled").length;
          const statusData = [
            { name: "Open", value: open, color: "#22c55e" },
            { name: "Resolved", value: resolved, color: "#3b82f6" },
            { name: "Cancelled", value: cancelled, color: "#6b7280" },
          ].filter((d) => d.value > 0);

          // YES vs NO pools
          const totalYes = markets.reduce((s, m) => s + (m.yesPoolSats ?? 0), 0);
          const totalNo = markets.reduce((s, m) => s + (m.noPoolSats ?? 0), 0);
          const yesNoData = [
            { name: "YES", value: parseFloat((totalYes / 1e8).toFixed(6)), fill: "#22c55e" },
            { name: "NO", value: parseFloat((totalNo / 1e8).toFixed(6)), fill: "#ef4444" },
          ];

          // Key metrics
          const avgVolume = markets.length ? (stats?.totalVolumeSats ?? 0) / markets.length : 0;
          const resolvedMarkets = markets.filter((m) => m.status === "resolved");
          const totalFees = resolvedMarkets.reduce((s, m) => s + Math.floor((m.totalVolumeSats ?? 0) * 0.02), 0);
          const avgPositions = markets.length ? (stats?.totalPositions ?? 0) / markets.length : 0;

          const tooltipStyle = { backgroundColor: "hsl(222.2 47.4% 8%)", border: "1px solid hsl(217.2 32.6% 17.5%)", borderRadius: "8px", fontSize: "12px" };

          return (
            <div className="space-y-5">
              {/* Key metrics row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: "Avg Volume / Market", value: formatSats(Math.round(avgVolume)), color: "text-primary" },
                  { label: "Avg Positions / Market", value: avgPositions.toFixed(1), color: "text-purple-400" },
                  { label: "Fees Collected", value: formatSats(totalFees), color: "text-orange-400" },
                  { label: "YES Pool Share", value: (totalYes + totalNo) > 0 ? `${Math.round((totalYes / (totalYes + totalNo)) * 100)}%` : "—", color: "text-green-400" },
                ].map((m) => (
                  <div key={m.label} className="border border-border rounded-xl bg-card px-4 py-3">
                    <div className={`text-xs mb-1 ${m.color}`}>{m.label}</div>
                    <div className="font-mono font-bold text-base">{m.value}</div>
                  </div>
                ))}
              </div>

              <div className="grid lg:grid-cols-2 gap-5">
                {/* Top markets by volume */}
                <div className="border border-border rounded-xl bg-card p-4">
                  <div className="text-sm font-semibold mb-4 flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-primary" />
                    Top Markets by Volume (BCH)
                  </div>
                  {topByVolume.length === 0 ? (
                    <div className="text-xs text-muted-foreground text-center py-8">No volume data yet</div>
                  ) : (
                    <ResponsiveContainer width="100%" height={220}>
                      <BarChart data={topByVolume} layout="vertical" margin={{ left: 0, right: 30, top: 0, bottom: 0 }}>
                        <XAxis type="number" tick={{ fontSize: 10, fill: "hsl(215 20.2% 55%)" }} tickFormatter={(v) => `${v}`} />
                        <YAxis type="category" dataKey="name" tick={{ fontSize: 9, fill: "hsl(215 20.2% 55%)" }} width={110} />
                        <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`${v} BCH`, "Volume"]} />
                        <Bar dataKey="volume" radius={[0, 4, 4, 0]}>
                          {topByVolume.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>

                {/* Volume by category */}
                <div className="border border-border rounded-xl bg-card p-4">
                  <div className="text-sm font-semibold mb-4 flex items-center gap-2">
                    <PieIcon className="w-4 h-4 text-purple-400" />
                    Volume by Category
                  </div>
                  {catData.length === 0 ? (
                    <div className="text-xs text-muted-foreground text-center py-8">No data yet</div>
                  ) : (
                    <ResponsiveContainer width="100%" height={220}>
                      <PieChart>
                        <Pie data={catData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value">
                          {catData.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                        </Pie>
                        <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`${v} BCH`, "Volume"]} />
                        <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: "11px" }} />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>

              <div className="grid lg:grid-cols-2 gap-5">
                {/* YES vs NO total volume */}
                <div className="border border-border rounded-xl bg-card p-4">
                  <div className="text-sm font-semibold mb-4 flex items-center gap-2">
                    <BarChart2 className="w-4 h-4 text-blue-400" />
                    Total YES vs NO Pool (BCH)
                  </div>
                  <ResponsiveContainer width="100%" height={160}>
                    <BarChart data={yesNoData} margin={{ top: 4, right: 20, left: 0, bottom: 4 }}>
                      <XAxis dataKey="name" tick={{ fontSize: 12, fill: "hsl(215 20.2% 55%)" }} />
                      <YAxis tick={{ fontSize: 10, fill: "hsl(215 20.2% 55%)" }} />
                      <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`${v} BCH`]} />
                      <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                        {yesNoData.map((d, i) => <Cell key={i} fill={d.fill} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Market status breakdown */}
                <div className="border border-border rounded-xl bg-card p-4">
                  <div className="text-sm font-semibold mb-4 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-green-400" />
                    Market Status Breakdown
                  </div>
                  {statusData.length === 0 ? (
                    <div className="text-xs text-muted-foreground text-center py-8">No markets yet</div>
                  ) : (
                    <ResponsiveContainer width="100%" height={160}>
                      <PieChart>
                        <Pie data={statusData} cx="50%" cy="50%" outerRadius={65} dataKey="value" label={({ name, value }) => `${name}: ${value}`} labelLine={false}>
                          {statusData.map((d, i) => <Cell key={i} fill={d.color} />)}
                        </Pie>
                        <Tooltip contentStyle={tooltipStyle} />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                  <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                    {[
                      { label: "Open", count: open, color: "text-green-400" },
                      { label: "Resolved", count: resolved, color: "text-blue-400" },
                      { label: "Cancelled", count: cancelled, color: "text-muted-foreground" },
                    ].map((s) => (
                      <div key={s.label} className="bg-muted/30 rounded-lg py-2">
                        <div className={`text-lg font-bold font-mono ${s.color}`}>{s.count}</div>
                        <div className="text-xs text-muted-foreground">{s.label}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {activeTab === "create" && <CreateMarketTab />}
      </div>
    </AdminGate>
  );
}
