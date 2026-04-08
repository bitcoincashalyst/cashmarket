import { X, Trophy, Gift, Code2, Moon, Sun, Target, BookOpen, HelpCircle, FileText, TrendingUp, PlusCircle, Briefcase, LogIn, Wallet, LogOut, Copy, Check } from "lucide-react";
import { Link } from "wouter";
import { useTheme } from "@/contexts/ThemeContext";
import { useWallet } from "@/contexts/WalletContext";
import { cn, truncateAddress } from "@/lib/utils";
import { useState } from "react";

interface Props {
  onClose: () => void;
  onLogin: () => void;
  onSignup: () => void;
}

type MenuItem = {
  icon: any;
  label: string;
  href: string | null;
  badge?: string;
};

const sections: Array<{ label: string; items: MenuItem[] }> = [
  {
    label: "Navigate",
    items: [
      { icon: TrendingUp, label: "Markets", href: "/" },
      { icon: PlusCircle, label: "Request Market", href: "/create" },
      { icon: Briefcase, label: "Portfolio", href: "/portfolio" },
      { icon: Trophy, label: "Leaderboard", href: "/leaderboard" },
    ],
  },
  {
    label: "Features",
    items: [
      { icon: Gift, label: "Rewards", href: "/rewards" },
      { icon: Target, label: "Accuracy", href: null, badge: "Soon" },
    ],
  },
  {
    label: "Developer",
    items: [
      { icon: Code2, label: "API Docs", href: "/api-docs" },
      { icon: BookOpen, label: "Documentation", href: "/docs" },
    ],
  },
  {
    label: "Support",
    items: [
      { icon: HelpCircle, label: "Help Center", href: "/help" },
      { icon: FileText, label: "Terms of Use", href: "/terms" },
    ],
  },
];

export default function HamburgerMenu({ onClose, onLogin, onSignup }: Props) {
  const { theme, toggleTheme } = useTheme();
  const { isConnected, address, walletName, walletIcon, disconnect } = useWallet();
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (address) {
      navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  };

  return (
    <div className="fixed inset-0 z-[90] flex justify-end">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-card border-l border-border w-72 h-full overflow-y-auto shadow-2xl flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <span className="font-bold text-sm">Menu</span>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors" data-testid="btn-close-menu">
            <X className="w-5 h-5" />
          </button>
        </div>

        {isConnected && address ? (
          <div className="px-4 py-4 border-b border-border space-y-3">
            <div className="flex items-center gap-3 p-3 rounded-xl bg-primary/5 border border-primary/20">
              <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                {walletIcon ? (
                  <img src={walletIcon} alt={walletName ?? "wallet"} className="w-5 h-5 rounded-full object-contain" />
                ) : (
                  <Wallet className="w-4 h-4 text-primary" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-muted-foreground">{walletName ?? "Connected wallet"}</p>
                <p className="font-mono text-xs text-primary truncate">{truncateAddress(address, 10)}</p>
              </div>
              <span className="w-2 h-2 rounded-full bg-green-400 shrink-0" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={handleCopy}
                data-testid="btn-menu-copy-address"
                className="flex items-center justify-center gap-1.5 py-2 rounded-lg border border-border text-xs font-medium hover:bg-muted transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? "Copied!" : "Copy"}
              </button>
              <button
                onClick={() => { disconnect(); onClose(); }}
                data-testid="btn-menu-disconnect"
                className="flex items-center justify-center gap-1.5 py-2 rounded-lg border border-red-500/30 text-xs font-medium text-red-400 hover:bg-red-500/10 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                Disconnect
              </button>
            </div>
          </div>
        ) : (
          <div className="px-4 py-4 border-b border-border flex gap-2">
            <button
              onClick={() => { onLogin(); onClose(); }}
              data-testid="btn-menu-login"
              className="flex-1 border border-border rounded-lg py-2 text-sm font-medium hover:bg-muted transition-colors flex items-center justify-center gap-1.5"
            >
              <LogIn className="w-3.5 h-3.5" />
              Log In
            </button>
            <button
              onClick={() => { onSignup(); onClose(); }}
              data-testid="btn-menu-signup"
              className="flex-1 bg-primary text-primary-foreground rounded-lg py-2 text-sm font-semibold hover:bg-primary/90 transition-colors"
            >
              Sign Up
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto py-2">
          {sections.map((section) => (
            <div key={section.label} className="mb-2">
              <div className="px-5 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">{section.label}</div>
              {section.items.map((item) => {
                const Icon = item.icon;
                const content = (
                  <div
                    className="flex items-center justify-between px-5 py-2.5 hover:bg-muted/60 cursor-pointer transition-colors group"
                    data-testid={`menu-item-${item.label.toLowerCase().replace(/\s+/g, "-")}`}
                    onClick={item.href ? onClose : undefined}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                      <span className="text-sm">{item.label}</span>
                    </div>
                    {item.badge && (
                      <span className="text-xs px-1.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">{item.badge}</span>
                    )}
                  </div>
                );
                return item.href ? (
                  <Link key={item.label} href={item.href}>{content}</Link>
                ) : (
                  <div key={item.label}>{content}</div>
                );
              })}
            </div>
          ))}
        </div>

        <div className="border-t border-border px-5 py-4">
          <button
            onClick={toggleTheme}
            data-testid="btn-dark-mode-toggle"
            className="flex items-center justify-between w-full p-3 rounded-lg bg-muted hover:bg-muted/80 transition-colors"
          >
            <div className="flex items-center gap-3">
              {theme === "dark" ? <Moon className="w-4 h-4 text-primary" /> : <Sun className="w-4 h-4 text-primary" />}
              <span className="text-sm font-medium">{theme === "dark" ? "Dark Mode" : "Light Mode"}</span>
            </div>
            <div className={cn(
              "w-9 h-5 rounded-full transition-colors relative",
              theme === "dark" ? "bg-primary" : "bg-muted-foreground/30"
            )}>
              <div className={cn(
                "absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform",
                theme === "dark" ? "translate-x-4" : "translate-x-0.5"
              )} />
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
