import { X, Zap, ArrowRight, Shield } from "lucide-react";

interface Props {
  onClose: () => void;
  onConnectWallet: () => void;
}

export default function SignInModal({ onClose, onConnectWallet }: Props) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-card border border-border rounded-2xl w-full max-w-sm mx-4 shadow-2xl overflow-hidden">
        <button
          onClick={onClose}
          data-testid="btn-close-modal"
          className="absolute top-4 right-4 p-1 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground z-10"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="px-8 pt-8 pb-7">
          <div className="flex justify-center mb-5">
            <div className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center shadow-lg shadow-primary/30">
              <Zap className="w-6 h-6 text-primary-foreground" strokeWidth={2.5} />
            </div>
          </div>

          <h2 className="text-xl font-bold text-center mb-1">Welcome to CashMarket</h2>
          <p className="text-sm text-muted-foreground text-center mb-7">
            Predict real-world events. Win Bitcoin Cash.
          </p>

          <button
            data-testid="btn-wallet-connect"
            onClick={() => { onClose(); onConnectWallet(); }}
            className="w-full flex items-center gap-3 px-4 py-3.5 rounded-xl border border-primary/40 bg-primary/5 hover:bg-primary/10 transition-all group"
          >
            <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center shrink-0 shadow-sm">
              <Zap className="w-5 h-5 text-primary-foreground" strokeWidth={2.5} />
            </div>
            <div className="text-left flex-1">
              <div className="text-sm font-semibold">Connect BCH Wallet</div>
              <div className="text-xs text-muted-foreground">Cashonize · Paytaca · Zapit · OPTN · Selene</div>
            </div>
            <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
          </button>

          <div className="mt-5 flex items-start gap-2.5 p-3 rounded-lg bg-muted/40 border border-border">
            <Shield className="w-4 h-4 text-primary mt-0.5 shrink-0" />
            <p className="text-xs text-muted-foreground leading-relaxed">
              Non-custodial. Your BCH stays in your wallet at all times. Connect via WalletConnect.
            </p>
          </div>
        </div>

        <div className="border-t border-border px-8 py-3 text-center">
          <p className="text-xs text-muted-foreground">
            <button className="hover:text-foreground transition-colors">Terms</button>
            <span className="mx-1.5">·</span>
            <button className="hover:text-foreground transition-colors">Privacy</button>
          </p>
        </div>
      </div>
    </div>
  );
}
