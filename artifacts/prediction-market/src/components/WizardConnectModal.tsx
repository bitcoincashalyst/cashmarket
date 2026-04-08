import { useEffect, useState } from "react";
import { X, CheckCircle, Loader2, Wallet, Copy, Check, AlertTriangle } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useWallet, type ConnectMethod } from "@/contexts/WalletContext";
import { truncateAddress } from "@/lib/utils";

const WC_WALLETS = [
  { name: "Cashonize", icon: "https://cashonize.com/images/cashonize-icon.png", desc: "Web & Desktop", fallback: "C", color: "#0AC18E" },
  { name: "Paytaca", icon: "https://paytaca.com/img/paytaca-app-icon.png", desc: "Mobile", fallback: "P", color: "#00C9A7" },
  { name: "Zapit", icon: "https://zapit.io/favicon.ico", desc: "Mobile", fallback: "Z", color: "#F5A623" },
  { name: "OPTN Wallet", icon: "https://raw.githubusercontent.com/OPTNLabs/OPTNWallet/main/public/icon.png", desc: "Mobile", fallback: "O", color: "#6D28D9" },
];

interface Props {
  onClose: () => void;
}

export default function WalletConnectModal({ onClose }: Props) {
  const {
    wcConnectUri, wcProjectIdMissing,
    isConnected, address, walletName, walletIcon,
    startConnect,
  } = useWallet();

  const [activeTab, setActiveTab] = useState<ConnectMethod>("walletconnect");
  const [wcError, setWcError] = useState<string | null>(null);

  // Auto-close on successful connection
  useEffect(() => {
    if (isConnected) {
      const t = setTimeout(onClose, 2500);
      return () => clearTimeout(t);
    }
    return;
  }, [isConnected, onClose]);

  const handleTabChange = (tab: ConnectMethod) => {
    setActiveTab(tab);
    setWcError(null);
    try {
      startConnect(tab);
    } catch (err) {
      setWcError((err as Error).message);
    }
  };

  // Start the active tab's connection on first open
  useEffect(() => {
    if (!isConnected) {
      handleTabChange(activeTab);
    }
  }, []);

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-card border border-border rounded-2xl w-full max-w-md mx-4 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div className="flex items-center gap-2">
            <Wallet className="w-4 h-4 text-primary" />
            <span className="font-bold text-sm">Connect BCH Wallet</span>
          </div>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground transition-colors"
            data-testid="btn-close-wizard-modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        {!isConnected && (
          <div className="flex border-b border-border">
            <TabButton
              active={activeTab === "walletconnect"}
              onClick={() => handleTabChange("walletconnect")}
              label="WalletConnect"
              sublabel="Cashonize · Paytaca · Zapit"
            />
          </div>
        )}

        {/* Body */}
        <div className="p-5">
          {isConnected ? (
            <ConnectedState address={address} walletName={walletName} walletIcon={walletIcon} />
          ) : activeTab === "walletconnect" ? (
            <WalletConnectTab
              uri={wcConnectUri}
              projectIdMissing={wcProjectIdMissing}
              error={wcError}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}

function TabButton({
  active, onClick, label, sublabel,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  sublabel: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex-1 py-2.5 px-3 text-left transition-colors border-b-2 ${
        active
          ? "border-primary bg-primary/5 text-foreground"
          : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/40"
      }`}
    >
      <p className="text-xs font-semibold">{label}</p>
      <p className="text-[10px] text-muted-foreground mt-0.5">{sublabel}</p>
    </button>
  );
}

function WalletConnectTab({
  uri, projectIdMissing, error,
}: {
  uri: string | null;
  projectIdMissing: boolean;
  error: string | null;
}) {
  const [copied, setCopied] = useState(false);

  const copyUri = () => {
    if (!uri) return;
    navigator.clipboard.writeText(uri).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  if (projectIdMissing) {
    return (
      <div className="flex flex-col items-center py-6 gap-3 text-center">
        <div className="w-12 h-12 rounded-full bg-yellow-500/10 flex items-center justify-center">
          <AlertTriangle className="w-6 h-6 text-yellow-400" />
        </div>
        <div>
          <p className="text-sm font-semibold">WalletConnect Project ID Required</p>
          <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
            Set <code className="font-mono bg-muted px-1 rounded">VITE_WALLETCONNECT_PROJECT_ID</code> in your environment to enable WalletConnect.
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Get a free ID at{" "}
            <a
              href="https://cloud.walletconnect.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              cloud.walletconnect.com
            </a>
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center py-6 gap-3 text-center">
        <AlertTriangle className="w-8 h-8 text-red-400" />
        <p className="text-sm text-muted-foreground">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground text-center">
        Open your wallet and scan to connect via WalletConnect v2.
      </p>

      {/* QR */}
      <div className="flex justify-center">
        <div className="p-3 bg-white rounded-xl shadow-inner relative">
          {uri ? (
            <QRCodeSVG value={uri} size={200} level="M" data-testid="wc-connect-qr" />
          ) : (
            <div className="w-[200px] h-[200px] flex items-center justify-center">
              <Loader2 className="w-8 h-8 text-gray-400 animate-spin" />
            </div>
          )}
        </div>
      </div>

      {/* Supported wallets */}
      <div className="space-y-1.5">
        <p className="text-xs text-muted-foreground text-center font-medium">Works with:</p>
        <div className="grid grid-cols-3 gap-2">
          {WC_WALLETS.map((w) => <WalletChip key={w.name} wallet={w} />)}
        </div>
      </div>

      {/* Copy URI */}
      {uri && (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground font-medium">Or copy the pairing URI:</p>
          <div className="flex items-center gap-2 bg-muted/60 border border-border rounded-lg px-3 py-2">
            <span className="font-mono text-[10px] text-muted-foreground flex-1 truncate">{uri}</span>
            <button
              onClick={copyUri}
              className="shrink-0 text-muted-foreground hover:text-foreground transition-colors"
              title="Copy URI"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      )}

      {/* Status */}
      <div className="flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-muted">
        {uri ? (
          <span className="flex items-center gap-1.5 text-xs text-green-400">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
            Waiting for wallet scan…
          </span>
        ) : (
          <span className="flex items-center gap-1.5 text-xs text-yellow-400">
            <Loader2 className="w-3 h-3 animate-spin" />
            Generating pairing URI…
          </span>
        )}
      </div>
    </div>
  );
}

function ConnectedState({
  address, walletName, walletIcon,
}: {
  address: string | null;
  walletName: string | null;
  walletIcon: string | null;
}) {
  return (
    <div className="flex flex-col items-center py-6 gap-4 text-center">
      <div className="w-16 h-16 rounded-full bg-primary/10 border-2 border-primary/30 flex items-center justify-center relative">
        {walletIcon ? (
          <img src={walletIcon} alt={walletName ?? ""} className="w-10 h-10 rounded-full object-contain" />
        ) : (
          <Wallet className="w-8 h-8 text-primary" />
        )}
        <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-green-500 flex items-center justify-center border-2 border-card">
          <CheckCircle className="w-3.5 h-3.5 text-white" />
        </div>
      </div>
      <div>
        <h3 className="font-bold text-lg">Wallet Connected!</h3>
        {walletName && <p className="text-sm text-muted-foreground">{walletName}</p>}
      </div>
      {address && (
        <div className="bg-muted rounded-lg px-4 py-2 w-full">
          <p className="text-xs text-muted-foreground mb-0.5">Your BCH Address</p>
          <p className="font-mono text-xs text-primary break-all">{truncateAddress(address, 16)}</p>
        </div>
      )}
      <p className="text-xs text-muted-foreground">Closing automatically…</p>
    </div>
  );
}

function WalletChip({ wallet }: { wallet: { name: string; icon: string; desc: string; fallback: string; color: string } }) {
  return (
    <div className="flex flex-col items-center gap-1.5 p-2 rounded-lg border border-border bg-muted/30 min-w-[72px]">
      <div
        className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm font-bold overflow-hidden"
        style={{ backgroundColor: wallet.color }}
      >
        <img
          src={wallet.icon}
          alt={wallet.name}
          className="w-full h-full object-contain"
          onError={(e) => {
            const el = e.currentTarget;
            el.style.display = "none";
            if (el.parentElement) el.parentElement.textContent = wallet.fallback;
          }}
        />
      </div>
      <div className="text-center">
        <p className="text-xs font-medium">{wallet.name}</p>
        <p className="text-[10px] text-muted-foreground">{wallet.desc}</p>
      </div>
    </div>
  );
}
