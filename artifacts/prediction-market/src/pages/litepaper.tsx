import { Link } from "wouter";
import { FileText, ArrowRight } from "lucide-react";

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20 space-y-4">
      <h2 className="text-2xl font-bold border-b border-border pb-3">{title}</h2>
      {children}
    </section>
  );
}

function Para({ children }: { children: React.ReactNode }) {
  return <p className="text-muted-foreground leading-relaxed text-[15px]">{children}</p>;
}

function Callout({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="border border-border rounded-xl bg-card p-5 text-center space-y-1">
      <div className="text-xs text-muted-foreground font-medium uppercase tracking-wider">{label}</div>
      <div className="text-3xl font-bold text-foreground">{value}</div>
      {sub && <div className="text-xs text-muted-foreground">{sub}</div>}
    </div>
  );
}

export function LitepaperContent() {
  return (
    <div className="space-y-10">
      <div className="border border-border rounded-2xl bg-card p-8 space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-semibold">
          Litepaper
        </div>
        <h1 className="text-4xl font-bold leading-tight">CashMarket</h1>
        <p className="text-xl text-muted-foreground leading-relaxed max-w-2xl">
          A non-custodial prediction marketplace on Bitcoin Cash, where every position is an independent CashScript smart contract and winners are paid directly on-chain.
        </p>
        <div className="flex items-center gap-4 pt-2 text-sm text-muted-foreground">
          <span>Version 1.0</span>
          <span>April 2026</span>
          <span>Chipnet (testnet)</span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Callout label="Platform fee" value="2%" sub="on winning payouts only" />
        <Callout label="Model" value="Parimutuel" sub="pool-based, no fixed odds" />
        <Callout label="Settlement" value="On-chain" sub="CashScript P2SH20 per position" />
      </div>

      <div className="space-y-12">
        <Section id="lp-overview" title="1. Overview">
          <Para>
            CashMarket is a prediction market platform built on Bitcoin Cash (BCH). It lets participants take positions on the outcome of real-world binary events, from cryptocurrency price milestones to sports results and global elections. If your prediction is correct, you receive a proportional share of the entire pool, minus a 2% platform fee. All funds are held in individual CashScript smart contracts from the moment a position is placed. CashMarket, or any other party, cannot access those funds except through the contract settlement logic.
          </Para>
          <Para>
            The platform currently operates on Chipnet, the BCH test network, where BCH has no real monetary value. This allows full protocol validation before a mainnet launch. Placing a position, confirming a transaction, and receiving a payout each follow the exact same path that will be used on mainnet.
          </Para>
        </Section>

        <Section id="lp-problem" title="2. The Problem">
          <Para>
            Prediction markets have proven to be among the most accurate forecasting mechanisms humans have built. They aggregate distributed information and produce probability estimates that consistently outperform traditional forecasting methods. Despite this, no production-grade prediction market has been built natively on Bitcoin Cash.
          </Para>
          <Para>
            Existing platforms on other chains share common weaknesses: funds flow through custodial smart contract pools rather than individual escrows, creating counterparty risk; resolution is opaque; and fees are extracted before settlement. CashMarket addresses all three.
          </Para>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-2">
            {[
              { problem: "Custodial pools", fix: "Each position is its own CashScript contract. No pooled custody." },
              { problem: "Opaque resolution", fix: "Admin key derivation is deterministic and auditable. Outcome is on-chain." },
              { problem: "Hidden fees", fix: "2% fee applies only to winners, only at payout. Zero fees on losing positions." },
            ].map((item) => (
              <div key={item.problem} className="border border-border rounded-xl bg-muted/30 p-4 space-y-2">
                <div className="text-xs font-semibold text-red-400 uppercase tracking-wider">Problem</div>
                <div className="text-sm font-semibold">{item.problem}</div>
                <div className="text-xs font-semibold text-green-400 uppercase tracking-wider mt-3">Solution</div>
                <div className="text-sm text-muted-foreground">{item.fix}</div>
              </div>
            ))}
          </div>
        </Section>

        <Section id="lp-how-it-works" title="3. How It Works">
          <Para>
            CashMarket uses a parimutuel pool model. All BCH staked on YES and all BCH staked on NO flows into a single pool. When the market resolves, the entire pool is distributed proportionally among winners, after the 2% platform fee is deducted. There are no fixed odds: the implied probability of each outcome is determined in real time by the ratio of pool sizes.
          </Para>
          <div className="border border-border rounded-xl bg-card overflow-hidden mt-4">
            <div className="px-5 py-3 border-b border-border bg-muted/30">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Market Lifecycle</span>
            </div>
            <div className="divide-y divide-border">
              {[
                { step: "1", title: "Market Created", body: "An admin creates a binary market with a question, YES/NO outcome labels, expiry timestamp, and a fixed price per share. The initial odds are set by the admin to seed the market." },
                { step: "2", title: "Positions Placed", body: "Participants connect a BCH wallet and buy shares on YES or NO. Each position generates a unique CashScript P2SH20 contract address. The participant sends BCH to that address directly from their wallet." },
                { step: "3", title: "Market Closes", body: "At the expiry timestamp, no new positions are accepted. The total YES pool and NO pool are fixed. Implied odds at close are the final probability signal." },
                { step: "4", title: "Admin Resolves", body: "The admin submits the correct outcome. The platform derives the per-market admin private key and sweeps all winning-side contract UTXOs in a single transaction, distributing 98% of the total pool proportionally to winners." },
                { step: "5", title: "Winners Paid On-Chain", body: "Each winning participant receives BCH directly to their wallet address. No claiming step, no gas, no UI interaction required. The sweep transaction is broadcast and confirmed like any standard BCH transaction." },
              ].map((item) => (
                <div key={item.step} className="px-5 py-4 flex gap-4">
                  <div className="w-7 h-7 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {item.step}
                  </div>
                  <div>
                    <div className="text-sm font-semibold mb-1">{item.title}</div>
                    <div className="text-sm text-muted-foreground leading-relaxed">{item.body}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Section>

        <Section id="lp-smart-contracts" title="4. Smart Contract Architecture">
          <Para>
            Every position on CashMarket is backed by a unique instance of the PredictionBet CashScript contract deployed to a P2SH20 address. The contract is parameterised at instantiation time with four values: the hash of the admin public key for this market, the hash of the participant's public key, the market expiry timestamp, and the unique position ID. Because all four values differ across positions and markets, every contract address is cryptographically distinct.
          </Para>
          <Para>
            The contract has two settlement paths. The first requires a valid signature from the market's admin key, allowing the platform to sweep the UTXO to the correct recipient after resolution. The second path is a permissionless escape hatch: if 30 days pass after the market expiry timestamp and the admin has not resolved, any participant can reclaim their own funds using only their wallet's private key. This ensures participants are never permanently locked out of their funds.
          </Para>
          <div className="bg-muted/30 border border-border rounded-xl p-5 font-mono text-sm space-y-1 text-muted-foreground mt-2">
            <div className="text-xs text-muted-foreground/60 mb-3 font-sans uppercase tracking-wider">Contract paths (simplified)</div>
            <div><span className="text-primary">adminPayout</span><span className="opacity-60">  requires(checkSig(adminSig, adminPk))</span></div>
            <div className="opacity-40">// admin can sweep to any recipient after resolution</div>
            <div className="mt-2"><span className="text-green-400">refund</span><span className="opacity-60">      requires(checkSig(bettorSig, bettorPk))</span></div>
            <div className="opacity-40">// participant can self-refund after expiresAt + 30 days</div>
          </div>
        </Section>

        <Section id="lp-fees" title="5. Fee Structure">
          <Para>
            CashMarket charges a single fee of 2% on winning payouts. There is no deposit fee, no trading fee, and no fee on losing positions. The fee is deducted during the payout sweep: the platform retains 2% of the total pool and distributes the remaining 98% to winning participants.
          </Para>
          <div className="border border-border rounded-xl overflow-hidden mt-2">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="text-left px-5 py-3 font-semibold text-muted-foreground">Action</th>
                  <th className="text-left px-5 py-3 font-semibold text-muted-foreground">Fee</th>
                  <th className="text-left px-5 py-3 font-semibold text-muted-foreground">Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                <tr><td className="px-5 py-3">Placing a position</td><td className="px-5 py-3 text-green-400 font-semibold">None</td><td className="px-5 py-3 text-muted-foreground">You pay only BCH network fees</td></tr>
                <tr><td className="px-5 py-3">Losing a market</td><td className="px-5 py-3 text-green-400 font-semibold">None</td><td className="px-5 py-3 text-muted-foreground">Your stake goes to the winning pool</td></tr>
                <tr><td className="px-5 py-3">Winning a market</td><td className="px-5 py-3 text-yellow-400 font-semibold">2%</td><td className="px-5 py-3 text-muted-foreground">Deducted from total pool at payout</td></tr>
                <tr><td className="px-5 py-3">Self-refund after expiry</td><td className="px-5 py-3 text-green-400 font-semibold">None</td><td className="px-5 py-3 text-muted-foreground">100% returned via refund path</td></tr>
              </tbody>
            </table>
          </div>
        </Section>

        <Section id="lp-referrals" title="6. Referral System">
          <Para>
            CashMarket includes a referral program. Each participant can generate a unique short-code referral link. When a new participant connects their wallet via a referral link, the referring address accumulates referral credit. Referral codes are 8-character hexadecimal strings stored on-chain in the platform database and resolvable via the API. Referral points are tracked and will be redeemable for platform benefits including reduced fees and exclusive market access in future versions.
          </Para>
        </Section>

        <Section id="lp-roadmap" title="7. Roadmap Summary">
          <Para>
            CashMarket is currently in active development on Chipnet. The following phases define the path to a fully permissionless, decentralised prediction market.
          </Para>
          <div className="space-y-3 mt-2">
            {[
              { phase: "Phase 1", label: "Chipnet (Live)", items: "Parimutuel markets, CashScript P2SH20 contracts, admin resolution, referral system, portfolio, leaderboard, BCH Smart Wallet integration." },
              { phase: "Phase 2", label: "Mainnet Launch (Q3 2026)", items: "Real BCH deployment, liquidity bootstrapping program, mobile-optimised UI, resolution notifications." },
              { phase: "Phase 3", label: "Community Markets (Q4 2026)", items: "Open market creation with curation bond, dispute flagging, position export, creator revenue share." },
              { phase: "Phase 4", label: "Trading Engine (Q2 2027)", items: "Central Limit Order Book, AMM liquidity backstop, position tokens, liquidity provider yield." },
              { phase: "Phase 5", label: "Decentralised Resolution (2027)", items: "Oracle-driven resolution for price feeds and sports data, multi-sig admin, CashTokens shares." },
            ].map((r) => (
              <div key={r.phase} className="flex gap-4 border border-border rounded-xl p-4 bg-card">
                <div className="shrink-0 w-24">
                  <div className="text-xs font-bold text-primary">{r.phase}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{r.label}</div>
                </div>
                <div className="text-sm text-muted-foreground leading-relaxed">{r.items}</div>
              </div>
            ))}
          </div>
        </Section>

        <Section id="lp-participate" title="8. How to Participate">
          <Para>
            CashMarket is open to anyone with a BCH-compatible wallet that supports WalletConnect. The platform currently runs on Chipnet, so test BCH is required. Test BCH has no monetary value and can be obtained for free from the Chipnet faucet linked in the platform banner.
          </Para>
          <div className="flex items-center gap-3 flex-wrap mt-4">
            <Link href="/">
              <button className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity">
                Explore markets
                <ArrowRight className="w-4 h-4" />
              </button>
            </Link>
          </div>
        </Section>

        <div className="border-t border-border pt-8 text-xs text-muted-foreground space-y-2">
          <p className="font-semibold text-foreground">Disclaimer</p>
          <p>
            CashMarket is currently operating on Chipnet, a BCH test network. All BCH used on Chipnet has no monetary value. This litepaper is provided for informational purposes only. Participation in prediction markets involves risk. Nothing in this document constitutes financial advice. The protocol is in active development and subject to change.
          </p>
          <p>CashMarket v1.0 | April 2026 | Built on Bitcoin Cash</p>
        </div>
      </div>
    </div>
  );
}

export default function LitepaperPage() {
  return (
    <div className="px-6 py-10 max-w-4xl">
      <div className="flex items-center gap-2 mb-8">
        <FileText className="w-5 h-5 text-primary" />
        <span className="text-sm font-medium text-muted-foreground">CashMarket</span>
        <span className="text-muted-foreground/40">/</span>
        <span className="text-sm font-medium">Litepaper</span>
        <span className="ml-auto text-xs text-muted-foreground font-mono">v1.0, April 2026</span>
      </div>
      <LitepaperContent />
    </div>
  );
}
