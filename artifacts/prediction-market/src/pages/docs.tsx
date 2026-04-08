import { useState } from "react";
import { BookOpen, Zap, TrendingUp, Shield, Code2, ChevronDown, ChevronUp, ArrowRight, FileText } from "lucide-react";
import { Link } from "wouter";
import { LitepaperContent } from "./litepaper";
import { WhitepaperContent } from "./whitepaper";

const userGuideSections = [
  {
    id: "getting-started",
    icon: Zap,
    title: "Getting Started",
    color: "text-primary",
    content: [
      {
        heading: "What is CashMarket?",
        body: "CashMarket is a prediction market platform built on Bitcoin Cash (BCH). You buy shares on the outcome of real-world events. If your prediction is correct, you earn a share of the losing pool. All funds are held in on-chain smart contracts. Nobody can move them except the settlement logic.",
      },
      {
        heading: "What do I need?",
        body: "A WalletConnect-compatible BCH wallet (e.g. Paytaca) connected to Chipnet (the BCH test network). Chipnet BCH has no real monetary value. It exists for testing only. You can get free test BCH from the faucet linked in the banner at the top of every page.",
      },
      {
        heading: "Step-by-step",
        body: "1. Get a WalletConnect-compatible wallet and switch it to Chipnet.\n2. Click 'Get test BCH' in the yellow banner to fund your wallet from the faucet.\n3. Click 'Sign In' in the top-right and connect your wallet.\n4. Browse open markets, pick a side (YES or NO), choose how many shares to buy, and confirm in your wallet.\n5. Your position appears in your Portfolio.",
      },
    ],
  },
  {
    id: "how-trading-works",
    icon: TrendingUp,
    title: "How Trading Works",
    color: "text-blue-400",
    content: [
      {
        heading: "Shares model",
        body: "Each market has a fixed price per share set by the admin at creation (e.g. 0.001 BCH per share). You choose how many shares to buy on YES or NO. Your total cost is shares × price-per-share. Quick-pick buttons (1, 10, 50, 100, 500 shares) are available for speed.",
      },
      {
        heading: "Parimutuel pool",
        body: "CashMarket uses a parimutuel (pool-based) model. All BCH from both YES and NO buyers goes into a single pool. When the market resolves, winners split the entire pool proportionally to their stake, after a 2% platform fee.",
      },
      {
        heading: "Odds display",
        body: "The YES% and NO% shown on each market card are the implied odds derived from pool sizes, not fixed odds. They update in real time as more positions are added. A 75% YES means the YES pool holds 75% of all funds currently wagered.",
      },
      {
        heading: "Pending vs confirmed",
        body: "After you sign the transaction, your position is recorded as Pending until the BCH transaction confirms on-chain. Confirmation typically takes 10–30 seconds on Chipnet. Your portfolio shows both pending and confirmed positions.",
      },
    ],
  },
  {
    id: "payouts",
    icon: ArrowRight,
    title: "Payouts and Resolution",
    color: "text-green-400",
    content: [
      {
        heading: "How resolution works",
        body: "Markets are resolved by the CashMarket admin once the real-world outcome is known. The admin selects YES or NO on the market detail page, which triggers an on-chain payout transaction to all winning addresses.",
      },
      {
        heading: "Payout formula",
        body: "Payout = (your stake / total winning-side stake) × total pool × 0.98\n\nExample: pool is 1 BCH, you staked 0.1 BCH on YES, total YES pool is 0.4 BCH. You receive (0.1 / 0.4) × 1 × 0.98 = 0.245 BCH.",
      },
      {
        heading: "Platform fee",
        body: "A 2% fee is deducted from the gross payout pool on resolution. This fee is collected by the admin wallet to cover operating costs. There are no fees on entry.",
      },
      {
        heading: "Cancellations",
        body: "If a market is cancelled (e.g. the event did not occur or was inconclusive), all participants are refunded their original stake in full. No fee is charged on refunds.",
      },
    ],
  },
  {
    id: "smart-contracts",
    icon: Shield,
    title: "Smart Contracts",
    color: "text-purple-400",
    content: [
      {
        heading: "CashScript P2SH20",
        body: "Every individual position is locked in a unique CashScript P2SH20 smart contract deployed to Chipnet. The contract encodes the participant address, market ID, and side (YES/NO). Funds can only be unlocked by a valid resolution transaction from the admin key or a refund transaction on cancellation.",
      },
      {
        heading: "Why per-position contracts?",
        body: "Separate contracts per position mean funds are non-custodial from the moment you sign. The platform server never holds private keys to user funds. Only the CashScript contract logic controls disbursement.",
      },
      {
        heading: "Chipnet (testnet)",
        body: "CashMarket currently runs on Chipnet, the BCH test network. All contracts, transactions, and balances shown are test-only and have no real-world monetary value. A mainnet launch will follow after testing is complete.",
      },
    ],
  },
];

type Tab = "guide" | "litepaper" | "whitepaper";

export default function DocsPage() {
  const [tab, setTab] = useState<Tab>("guide");
  const [open, setOpen] = useState<string | null>("getting-started");

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: "guide", label: "User Guide", icon: <BookOpen className="w-4 h-4" /> },
    { id: "litepaper", label: "Litepaper", icon: <FileText className="w-4 h-4" /> },
    { id: "whitepaper", label: "Whitepaper", icon: <Code2 className="w-4 h-4" /> },
  ];

  return (
    <div className="px-6 py-10">
      <div className="flex items-center gap-3 mb-2">
        <BookOpen className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold">Documentation</h1>
      </div>
      <p className="text-muted-foreground mb-6">
        Everything you need to understand and use CashMarket.
      </p>

      <div className="flex items-center gap-1 border-b border-border mb-8">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px ${
              tab === t.id
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
        <span className="ml-auto text-xs text-muted-foreground font-mono pr-1">v1.0, April 2026</span>
      </div>

      {tab === "guide" && (
        <>
          <div className="flex flex-col gap-3">
            {userGuideSections.map((section) => {
              const Icon = section.icon;
              const isOpen = open === section.id;
              return (
                <div key={section.id} className="border border-border rounded-xl overflow-hidden">
                  <button
                    className="w-full flex items-center justify-between px-5 py-4 hover:bg-muted/30 transition-colors"
                    onClick={() => setOpen(isOpen ? null : section.id)}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-4 h-4 ${section.color}`} />
                      <span className="font-semibold">{section.title}</span>
                    </div>
                    {isOpen ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 flex flex-col gap-5 border-t border-border">
                      {section.content.map((block) => (
                        <div key={block.heading} className="pt-4">
                          <h3 className="font-semibold mb-1">{block.heading}</h3>
                          <p className="text-sm text-muted-foreground whitespace-pre-line leading-relaxed">
                            {block.body}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-10 p-5 rounded-xl border border-border bg-muted/20">
            <div className="flex items-center gap-2 mb-2">
              <Code2 className="w-4 h-4 text-primary" />
              <span className="font-semibold text-sm">Developer?</span>
            </div>
            <p className="text-sm text-muted-foreground mb-3">
              Access raw market data and positions via the REST API.
            </p>
            <Link href="/api-docs">
              <button className="text-sm text-primary hover:underline flex items-center gap-1">
                View API Reference <ArrowRight className="w-3 h-3" />
              </button>
            </Link>
          </div>
        </>
      )}

      {tab === "litepaper" && <LitepaperContent />}
      {tab === "whitepaper" && <WhitepaperContent />}
    </div>
  );
}
