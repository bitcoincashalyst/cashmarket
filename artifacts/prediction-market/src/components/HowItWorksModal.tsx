import { useState } from "react";
import { X, ArrowRight, ArrowLeft, Zap, TrendingUp, Coins, ShieldCheck, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  onClose: () => void;
  onLogin: () => void;
  onSignup: () => void;
  onOpenWallet: () => void;
}

const STEPS = [
  {
    id: 1,
    title: "What is CashMarket?",
    subtitle: "A decentralized prediction marketplace on Bitcoin Cash",
    description:
      "CashMarket is a curated prediction marketplace on Bitcoin Cash. Our team creates and verifies markets covering crypto prices, sports and politics. Every market is backed by a CashScript smart contract on the BCH blockchain.",
    illustration: <MarketIllustration />,
  },
  {
    id: 2,
    title: "Browse & Trade Markets",
    subtitle: "Pick YES or NO on any open question",
    description:
      "Browse open prediction markets, study the odds, and buy shares in BCH. The more BCH in your chosen pool, the better the odds for the other side. This is a parimutuel system.",
    illustration: <OddsIllustration />,
  },
  {
    id: 3,
    title: "Smart Contract Escrow",
    subtitle: "Funds locked on-chain until resolution",
    description:
      "When you trade, your BCH is sent to a CashScript P2SH contract address on the Bitcoin Cash network. No one, not even CashMarket, can access the funds until the market resolves.",
    illustration: <ContractIllustration />,
  },
  {
    id: 4,
    title: "Get Paid When You're Right",
    subtitle: "Winners share the entire pool",
    description:
      "When a market resolves, the oracle submits the outcome on-chain. All BCH from the losing pool is distributed proportionally to winning participants. No platform cut, pure peer-to-peer.",
    illustration: <RewardIllustration />,
  },
  {
    id: 5,
    title: "Start Predicting",
    subtitle: "Create an account or connect your BCH wallet",
    description:
      "Sign up with email to track your predictions, or connect your BCH wallet directly to start predicting without creating an account.",
    illustration: null,
    isFinal: true,
  },
];

function MarketIllustration() {
  return (
    <svg viewBox="0 0 320 200" className="w-full h-full" fill="none">
      <rect x="20" y="20" width="280" height="160" rx="12" fill="hsl(222.2 47.4% 8%)" stroke="hsl(217.2 32.6% 17.5%)" strokeWidth="1.5"/>
      <rect x="36" y="36" width="80" height="20" rx="6" fill="hsl(163 100% 40% / 0.15)" />
      <rect x="36" y="36" width="40" height="20" rx="6" fill="hsl(163 100% 40% / 0.3)" />
      <text x="56" y="50" textAnchor="middle" fill="hsl(163 100% 40%)" fontSize="9" fontFamily="monospace">Crypto</text>
      <rect x="124" y="36" width="36" height="20" rx="6" fill="hsl(163 100% 40% / 0.1)" />
      <text x="142" y="50" textAnchor="middle" fill="hsl(163 100% 40%)" fontSize="9" fontFamily="monospace">Open</text>
      <text x="36" y="78" fill="hsl(0 0% 95%)" fontSize="11" fontWeight="600" fontFamily="sans-serif">Will BCH reach $1000 by 2025?</text>
      <rect x="36" y="92" width="200" height="6" rx="3" fill="hsl(217.2 32.6% 17.5%)"/>
      <rect x="36" y="92" width="128" height="6" rx="3" fill="#22c55e"/>
      <text x="36" y="115" fill="#22c55e" fontSize="9" fontFamily="monospace">YES 64%</text>
      <text x="200" y="115" fill="#ef4444" fontSize="9" fontFamily="monospace">NO 36%</text>
      <rect x="36" y="124" width="68" height="24" rx="6" fill="#22c55e"/>
      <text x="70" y="140" textAnchor="middle" fill="white" fontSize="10" fontWeight="700">Buy YES</text>
      <rect x="116" y="124" width="68" height="24" rx="6" fill="#ef4444"/>
      <text x="150" y="140" textAnchor="middle" fill="white" fontSize="10" fontWeight="700">Buy NO</text>
      <text x="264" y="85" textAnchor="middle" fill="hsl(0 0% 95%)" fontSize="22" fontWeight="800" fontFamily="sans-serif">64%</text>
      <text x="264" y="100" textAnchor="middle" fill="hsl(215 20.2% 55%)" fontSize="8" fontFamily="sans-serif">YES chance</text>
    </svg>
  );
}

function OddsIllustration() {
  return (
    <svg viewBox="0 0 320 200" className="w-full h-full" fill="none">
      <rect x="20" y="30" width="130" height="140" rx="12" fill="hsl(222.2 47.4% 8%)" stroke="hsl(217.2 32.6% 17.5%)" strokeWidth="1.5"/>
      <text x="85" y="70" textAnchor="middle" fill="#22c55e" fontSize="28" fontWeight="800">YES</text>
      <text x="85" y="92" textAnchor="middle" fill="#22c55e" fontSize="16" fontWeight="700">64%</text>
      <rect x="36" y="105" width="98" height="8" rx="4" fill="hsl(217.2 32.6% 17.5%)"/>
      <rect x="36" y="105" width="63" height="8" rx="4" fill="#22c55e"/>
      <text x="85" y="132" textAnchor="middle" fill="hsl(215 20.2% 55%)" fontSize="9">1.6203 BCH pooled</text>
      <rect x="36" y="145" width="98" height="22" rx="6" fill="hsl(163 100% 40%)"/>
      <text x="85" y="160" textAnchor="middle" fill="white" fontSize="10" fontWeight="700">Buy YES</text>

      <rect x="170" y="30" width="130" height="140" rx="12" fill="hsl(222.2 47.4% 8%)" stroke="hsl(217.2 32.6% 17.5%)" strokeWidth="1.5"/>
      <text x="235" y="70" textAnchor="middle" fill="#ef4444" fontSize="28" fontWeight="800">NO</text>
      <text x="235" y="92" textAnchor="middle" fill="#ef4444" fontSize="16" fontWeight="700">36%</text>
      <rect x="186" y="105" width="98" height="8" rx="4" fill="hsl(217.2 32.6% 17.5%)"/>
      <rect x="186" y="105" width="35" height="8" rx="4" fill="#ef4444"/>
      <text x="235" y="132" textAnchor="middle" fill="hsl(215 20.2% 55%)" fontSize="9">0.9272 BCH pooled</text>
      <rect x="186" y="145" width="98" height="22" rx="6" fill="hsl(217.2 32.6% 22%)"/>
      <text x="235" y="160" textAnchor="middle" fill="hsl(0 0% 75%)" fontSize="10" fontWeight="700">Buy NO</text>
    </svg>
  );
}

function ContractIllustration() {
  return (
    <svg viewBox="0 0 320 200" className="w-full h-full" fill="none">
      <circle cx="60" cy="100" r="36" fill="hsl(222.2 47.4% 8%)" stroke="hsl(217.2 32.6% 17.5%)" strokeWidth="1.5"/>
      <text x="60" y="96" textAnchor="middle" fill="hsl(163 100% 40%)" fontSize="9" fontFamily="monospace">Your</text>
      <text x="60" y="108" textAnchor="middle" fill="hsl(163 100% 40%)" fontSize="9" fontFamily="monospace">Wallet</text>

      <path d="M100 100 L148 100" stroke="hsl(163 100% 40%)" strokeWidth="2" strokeDasharray="4 3"/>
      <polygon points="148,96 160,100 148,104" fill="hsl(163 100% 40%)"/>

      <rect x="160" y="68" width="80" height="64" rx="10" fill="hsl(222.2 47.4% 8%)" stroke="hsl(163 100% 40%)" strokeWidth="1.5"/>
      <text x="200" y="96" textAnchor="middle" fill="hsl(163 100% 40%)" fontSize="9" fontFamily="monospace">CashScript</text>
      <text x="200" y="108" textAnchor="middle" fill="hsl(163 100% 40%)" fontSize="9" fontFamily="monospace">Contract</text>
      <rect x="186" y="114" width="28" height="10" rx="3" fill="hsl(163 100% 40% / 0.2)"/>
      <text x="200" y="122" textAnchor="middle" fill="hsl(163 100% 40%)" fontSize="7" fontFamily="monospace">Locked</text>

      <path d="M245 100 L265 100" stroke="hsl(217.2 32.6% 40%)" strokeWidth="2" strokeDasharray="4 3"/>

      <circle cx="290" cy="100" r="24" fill="hsl(222.2 47.4% 8%)" stroke="hsl(217.2 32.6% 17.5%)" strokeWidth="1.5"/>
      <text x="290" y="96" textAnchor="middle" fill="hsl(215 20.2% 55%)" fontSize="7" fontFamily="monospace">BCH</text>
      <text x="290" y="107" textAnchor="middle" fill="hsl(215 20.2% 55%)" fontSize="7" fontFamily="monospace">Chain</text>

      <text x="160" y="156" textAnchor="middle" fill="hsl(215 20.2% 55%)" fontSize="8" fontFamily="monospace">bitcoincash:qr6sxn2d7l...wy4rg</text>
    </svg>
  );
}

function RewardIllustration() {
  return (
    <svg viewBox="0 0 320 200" className="w-full h-full" fill="none">
      <rect x="90" y="20" width="140" height="80" rx="12" fill="hsl(222.2 47.4% 8%)" stroke="hsl(163 100% 40%)" strokeWidth="1.5"/>
      <text x="160" y="52" textAnchor="middle" fill="hsl(163 100% 40%)" fontSize="11" fontFamily="monospace">Winning Pool</text>
      <text x="160" y="72" textAnchor="middle" fill="hsl(0 0% 95%)" fontSize="20" fontWeight="800">2.54 BCH</text>

      <path d="M100 105 L60 145" stroke="hsl(163 100% 40%)" strokeWidth="2"/>
      <path d="M160 105 L160 145" stroke="hsl(163 100% 40%)" strokeWidth="2"/>
      <path d="M220 105 L260 145" stroke="hsl(163 100% 40%)" strokeWidth="2"/>

      {[
        { x: 30, bch: "1.12", pct: "44%" },
        { x: 130, bch: "0.89", pct: "35%" },
        { x: 230, bch: "0.53", pct: "21%" },
      ].map((w) => (
        <g key={w.x}>
          <circle cx={w.x + 30} cy={165} r={22} fill="hsl(163 100% 40% / 0.15)" stroke="hsl(163 100% 40%)" strokeWidth="1.5"/>
          <text x={w.x + 30} y={161} textAnchor="middle" fill="#22c55e" fontSize="9" fontFamily="monospace">{w.bch}</text>
          <text x={w.x + 30} y={172} textAnchor="middle" fill="hsl(215 20.2% 55%)" fontSize="7">{w.pct}</text>
        </g>
      ))}
      <text x="160" y="198" textAnchor="middle" fill="hsl(215 20.2% 55%)" fontSize="8">Distributed proportionally to YES participants</text>
    </svg>
  );
}

export default function HowItWorksModal({ onClose, onLogin, onSignup, onOpenWallet }: Props) {
  const [step, setStep] = useState(0);
  const current = STEPS[step];
  const isFirst = step === 0;
  const isLast = step === STEPS.length - 1;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-card border border-border rounded-2xl w-full max-w-lg mx-4 shadow-2xl overflow-hidden">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 text-muted-foreground hover:text-foreground transition-colors"
          data-testid="btn-close-how-it-works"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="p-6">
          {!current.isFinal && current.illustration && (
            <div className="w-full h-44 mb-5 rounded-xl bg-background/50 border border-border overflow-hidden flex items-center justify-center">
              {current.illustration}
            </div>
          )}

          {current.isFinal ? (
            <FinalStep onLogin={onLogin} onSignup={onSignup} onClose={onClose} onOpenWallet={onOpenWallet} />
          ) : (
            <>
              <div className="mb-1">
                <span className="text-xs font-mono text-primary">Step {current.id} of {STEPS.length - 1}</span>
              </div>
              <h2 className="text-xl font-bold mb-1">{current.title}</h2>
              <p className="text-sm text-primary font-medium mb-3">{current.subtitle}</p>
              <p className="text-sm text-muted-foreground leading-relaxed">{current.description}</p>
            </>
          )}
        </div>

        <div className="px-6 pb-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            {STEPS.map((_, i) => (
              <button
                key={i}
                onClick={() => setStep(i)}
                className={cn(
                  "rounded-full transition-all",
                  i === step ? "w-5 h-2 bg-primary" : "w-2 h-2 bg-muted-foreground/30 hover:bg-muted-foreground/50"
                )}
                data-testid={`step-dot-${i}`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {!isFirst && !current.isFinal && (
              <button
                onClick={() => setStep((s) => s - 1)}
                data-testid="btn-prev-step"
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg border border-border text-sm hover:bg-muted transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
            )}
            {!isLast && (
              <button
                onClick={() => setStep((s) => s + 1)}
                data-testid="btn-next-step"
                className="flex items-center gap-1.5 px-5 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors"
              >
                Next
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function FinalStep({ onLogin, onSignup, onClose, onOpenWallet }: { onLogin: () => void; onSignup: () => void; onClose: () => void; onOpenWallet: () => void }) {
  return (
    <div>
      <div className="flex items-center gap-3 mb-5">
        <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
          <Zap className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h2 className="text-lg font-bold">Ready to start?</h2>
          <p className="text-sm text-muted-foreground">Connect your BCH wallet or create an account</p>
        </div>
      </div>

      <div className="space-y-3 mb-4">
        <button
          onClick={() => { onOpenWallet(); onClose(); }}
          data-testid="btn-connect-wallet"
          className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <Wallet className="w-4 h-4" />
            <span>Connect BCH Wallet</span>
          </div>
          <ArrowRight className="w-4 h-4" />
        </button>

        <div className="grid grid-cols-3 gap-1.5">
          {["Paytaca", "Cashonize", "Selene"].map((w) => (
            <div key={w} className="text-center py-1.5 px-2 rounded-lg bg-muted border border-border text-xs text-muted-foreground font-medium">
              {w}
            </div>
          ))}
        </div>

        <div className="relative flex items-center gap-3">
          <div className="flex-1 h-px bg-border" />
          <span className="text-xs text-muted-foreground">or sign up</span>
          <div className="flex-1 h-px bg-border" />
        </div>

        <button
          onClick={() => { onSignup(); onClose(); }}
          data-testid="btn-hiw-signup"
          className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-border hover:border-primary/50 hover:bg-muted/60 transition-colors text-sm font-medium"
        >
          <span>Sign up with Email</span>
          <ArrowRight className="w-4 h-4 text-muted-foreground" />
        </button>

        <button
          onClick={() => { onLogin(); onClose(); }}
          data-testid="btn-hiw-login"
          className="w-full text-center py-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          Already have an account? <span className="text-primary font-medium">Log in</span>
        </button>
      </div>

      <p className="text-xs text-muted-foreground text-center leading-relaxed">
        By continuing you agree to our Terms of Use. CashMarket is a non-custodial platform. You control your BCH.
      </p>
    </div>
  );
}
