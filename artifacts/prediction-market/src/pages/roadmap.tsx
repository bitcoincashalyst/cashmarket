import { CheckCircle2, Circle, Clock, Rocket, Users, Zap, Shield, Globe, Cpu, ArrowRight, TrendingUp } from "lucide-react";
import { Link } from "wouter";

type Status = "live" | "in-progress" | "planned" | "research";

interface Feature {
  text: string;
  status?: Status;
}

interface Phase {
  id: string;
  label: string;
  title: string;
  timeframe: string;
  status: Status;
  color: string;
  borderColor: string;
  bgColor: string;
  dotColor: string;
  icon: React.ElementType;
  description: string;
  features: Feature[];
}

const phases: Phase[] = [
  {
    id: "foundation",
    label: "Phase 1",
    title: "Foundation",
    timeframe: "Live now · Chipnet",
    status: "live",
    color: "text-green-400",
    borderColor: "border-green-500/30",
    bgColor: "bg-green-500/5",
    dotColor: "bg-green-500",
    icon: Zap,
    description:
      "The core protocol is live on Chipnet. Every position is a real CashScript smart contract. No real money is at stake yet. This phase is about proving the system works end-to-end.",
    features: [
      { text: "Parimutuel prediction markets", status: "live" },
      { text: "CashScript P2SH20 on-chain contracts per position", status: "live" },
      { text: "Admin resolution with 2% fee sweep", status: "live" },
      { text: "Referral codes with short-link tracking", status: "live" },
      { text: "Portfolio & position history", status: "live" },
      { text: "Leaderboard & referral rewards", status: "live" },
      { text: "Admin dashboard with payout retry", status: "live" },
      { text: "BCH Smart Wallet integration on Chipnet, with native contract awareness, auto-labelled UTXOs, and one-tap position signing", status: "planned" },
    ],
  },
  {
    id: "mainnet",
    label: "Phase 2",
    title: "Mainnet Launch",
    timeframe: "Q3 2026",
    status: "in-progress",
    color: "text-blue-400",
    borderColor: "border-blue-500/30",
    bgColor: "bg-blue-500/5",
    dotColor: "bg-blue-500",
    icon: Rocket,
    description:
      "Real BCH, real stakes. The same contracts and logic move to mainnet after applying everything we learn on testnet (especially security fixes).",
    features: [
      { text: "BCH mainnet deployment", status: "in-progress" },
      { text: "Marketing push to grow early volume and creator adoption", status: "planned" },
      { text: "Mobile-first responsive UI overhaul", status: "in-progress" },
      { text: "In-app resolution & payout notifications", status: "live" },
      { text: "Market watchlist & bookmarks", status: "planned" },
      { text: "BCH ↔ USD price display throughout", status: "live" },
    ],
  },
  {
    id: "community",
    label: "Phase 3",
    title: "Community Markets",
    timeframe: "Q4 2026",
    status: "planned",
    color: "text-violet-400",
    borderColor: "border-violet-500/30",
    bgColor: "bg-violet-500/5",
    dotColor: "bg-violet-500",
    icon: Users,
    description:
      "Open market creation where anyone with a BCH address can propose a market. A curation bond ensures spam resistance and aligns incentives with quality.",
    features: [
      { text: "Permissioned market creation (deposit required)", status: "planned" },
      { text: "Community curation & dispute flagging", status: "planned" },
      { text: "Category browsing & discovery improvements", status: "planned" },
      { text: "Position history CSV / JSON export", status: "planned" },
      { text: "Creator revenue share on markets they launch", status: "research" },
      { text: "Embedded market widgets for third-party sites", status: "research" },
    ],
  },
  {
    id: "trading-engine",
    label: "Phase 4",
    title: "Trading Engine",
    timeframe: "Q2 2027",
    status: "research",
    color: "text-cyan-400",
    borderColor: "border-cyan-500/30",
    bgColor: "bg-cyan-500/5",
    dotColor: "bg-cyan-500",
    icon: TrendingUp,
    description:
      "Move beyond the single-entry parimutuel model. Introduce an order book where traders post bids and asks at specific probability prices, matched continuously by an on-chain-compatible engine, with an AMM curve serving as a liquidity backstop for thin markets.",
    features: [
      { text: "Central Limit Order Book (CLOB): place limit orders at exact probability prices", status: "research" },
      { text: "Automated Market Maker (AMM) curve as backstop for low-volume markets", status: "research" },
      { text: "Instant market orders filled against the live order book", status: "research" },
      { text: "Multi-option markets (candidate lists): each option has its own YES/NO market", status: "research" },
      { text: "Position tokens: tradeable YES/NO shares with on-chain representation", status: "research" },
      { text: "Real-time order book depth chart and recent trade feed", status: "research" },
      { text: "Liquidity provider program: earn a share of trading fees for providing depth", status: "research" },
      { text: "Portfolio P&L tracking against entry price", status: "research" },
    ],
  },
  {
    id: "decentralised",
    label: "Phase 5",
    title: "Decentralised Resolution",
    timeframe: "Q1 2027",
    status: "planned",
    color: "text-orange-400",
    borderColor: "border-orange-500/30",
    bgColor: "bg-orange-500/5",
    dotColor: "bg-orange-500",
    icon: Shield,
    description:
      "Replace single-admin trust with oracle-driven or multi-sig resolution. Markets with clear binary outcomes (price crosses, sports finals) resolve themselves.",
    features: [
      { text: "Price-feed oracle integration (BCH/USD, BTC/USD, …)", status: "planned" },
      { text: "Sports & election data oracle adapters", status: "research" },
      { text: "Multi-sig admin resolution (3-of-5 key holders)", status: "planned" },
      { text: "CashTokens native share representation", status: "research" },
      { text: "Permissionless refund path after oracle timeout", status: "planned" },
    ],
  },
  {
    id: "vision",
    label: "Long-term Vision",
    title: "Fully Permissionless",
    timeframe: "2027+",
    status: "research",
    color: "text-pink-400",
    borderColor: "border-pink-500/30",
    bgColor: "bg-pink-500/5",
    dotColor: "bg-pink-500",
    icon: Globe,
    description:
      "The endgame: a fully on-chain, governance-driven prediction market that no single entity controls. Admin keys are retired; the protocol governs itself.",
    features: [
      { text: "DAO governance for fees, market parameters & upgrades", status: "research" },
      { text: "Fully on-chain resolution (no off-chain admin)", status: "research" },
      { text: "Native mobile apps (iOS & Android)", status: "research" },
      { text: "Cross-chain bridges (BTC, ETH → BCH liquidity)", status: "research" },
      { text: "Liquidity mining & LP yield program", status: "research" },
    ],
  },
];

const statusMeta: Record<Status, { label: string; className: string; icon: React.ElementType }> = {
  live: {
    label: "Live",
    className: "bg-green-500/10 text-green-400 border border-green-500/20",
    icon: CheckCircle2,
  },
  "in-progress": {
    label: "In Progress",
    className: "bg-blue-500/10 text-blue-400 border border-blue-500/20",
    icon: Clock,
  },
  planned: {
    label: "Planned",
    className: "bg-muted text-muted-foreground border border-border",
    icon: Circle,
  },
  research: {
    label: "Research",
    className: "bg-pink-500/10 text-pink-400 border border-pink-500/20",
    icon: Cpu,
  },
};

function StatusBadge({ status }: { status: Status }) {
  const meta = statusMeta[status];
  const Icon = meta.icon;
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${meta.className}`}>
      <Icon className="w-3 h-3" />
      {meta.label}
    </span>
  );
}

export default function RoadmapPage() {
  return (
    <div className="px-6 py-10 space-y-12">
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-primary/10 text-primary border border-primary/20">
            Roadmap
          </span>
          <span className="text-xs text-muted-foreground">Last updated Q2 2026</span>
        </div>
        <h1 className="text-3xl font-bold leading-tight">Where CashMarket is going</h1>
        <p className="text-muted-foreground leading-relaxed">
          We're building toward a fully permissionless, oracle-resolved prediction market on Bitcoin Cash.
          This roadmap is a living document. Items shift as we learn more. Status badges show exactly where each piece stands.
        </p>

        <div className="flex items-center gap-3 flex-wrap pt-2">
          {(Object.keys(statusMeta) as Status[]).map((s) => (
            <StatusBadge key={s} status={s} />
          ))}
        </div>
      </div>

      <div className="relative">
        <div className="absolute left-[11px] top-6 bottom-6 w-px bg-border" />

        <div className="space-y-10">
          {phases.map((phase) => {
            const Icon = phase.icon;
            return (
              <div key={phase.id} className="relative pl-8">
                <div className={`absolute left-0 top-1.5 w-6 h-6 rounded-full ${phase.dotColor} flex items-center justify-center ring-4 ring-background`}>
                  <Icon className="w-3 h-3 text-white" />
                </div>

                <div className={`rounded-2xl border ${phase.borderColor} ${phase.bgColor} overflow-hidden`}>
                  <div className="px-5 py-4 border-b border-inherit">
                    <div className="flex items-start justify-between gap-3 flex-wrap">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`text-xs font-bold uppercase tracking-widest ${phase.color}`}>
                            {phase.label}
                          </span>
                          <span className="text-xs text-muted-foreground">·</span>
                          <span className="text-xs text-muted-foreground font-mono">{phase.timeframe}</span>
                        </div>
                        <h2 className="text-lg font-bold">{phase.title}</h2>
                      </div>
                      <StatusBadge status={phase.status} />
                    </div>
                    <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{phase.description}</p>
                  </div>

                  <div className="px-5 py-4">
                    <ul className="space-y-2.5">
                      {phase.features.map((f, i) => {
                        const fStatus = f.status ?? phase.status;
                        const isLive = fStatus === "live";
                        return (
                          <li key={i} className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <CheckCircle2
                                className={`w-4 h-4 shrink-0 ${isLive ? "text-green-400" : "text-muted-foreground/30"}`}
                              />
                              <span className={`text-sm ${isLive ? "text-foreground font-medium" : "text-muted-foreground"}`}>
                                {f.text}
                              </span>
                            </div>
                            {fStatus !== phase.status && <StatusBadge status={fStatus} />}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="border border-border rounded-2xl p-6 bg-card space-y-4">
        <h3 className="text-base font-semibold">Have a feature request?</h3>
        <p className="text-sm text-muted-foreground leading-relaxed">
          The roadmap is shaped by the community. If there's something you'd like to see, such as a new market category, an oracle integration, or a UX improvement, let us know.
          The best predictions come from a crowd.
        </p>
        <div className="flex items-center gap-3 flex-wrap">
          <Link href="/markets">
            <button className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity">
              Explore markets
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </Link>
          <Link href="/docs">
            <button className="flex items-center gap-1.5 px-4 py-2 rounded-lg border border-border text-sm font-medium hover:bg-muted transition-colors">
              Read the docs
            </button>
          </Link>
        </div>
      </div>
    </div>
  );
}
