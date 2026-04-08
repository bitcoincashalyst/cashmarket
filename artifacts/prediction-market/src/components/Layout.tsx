import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { Search, Menu, Info, Wallet, LogOut, ChevronDown, FlaskConical, Home, Activity, MoreHorizontal, ArrowUp } from "lucide-react";
import { cn, formatOdds, truncateAddress } from "@/lib/utils";
import { IS_CHIPNET, NETWORK_LABEL } from "@/lib/network";
import HamburgerMenu from "@/components/HamburgerMenu";
import HowItWorksModal from "@/components/HowItWorksModal";
import WalletConnectModal from "@/components/WizardConnectModal";
import SignInModal from "@/components/SignInModal";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useWallet } from "@/contexts/WalletContext";
import { useListMarkets } from "@workspace/api-client-react";
import NotificationPanel from "@/components/NotificationPanel";

const ADMIN_ADDRESS = (import.meta.env.VITE_ADMIN_BCH_ADDRESS as string | undefined)?.trim().toLowerCase() || "";

const CATEGORY_NAV = [
  { label: "Trending", value: "trending" },
  { label: "Breaking", value: "breaking" },
  { label: "New", value: "new" },
  { label: "Politics", value: "Politics" },
  { label: "Sports", value: "Sports" },
  { label: "Crypto", value: "Crypto" },
  { label: "Commodities", value: "Commodities" },
  { label: "Finance", value: "Finance" },
  { label: "Regulation", value: "Regulation" },
  { label: "Development", value: "Development" },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  const [location, navigate] = useLocation();
  const search = useSearch();
  const activeCat = new URLSearchParams(search).get("cat") ?? "trending";
  const [searchQuery, setSearchQuery] = useState("");
  const [signInOpen, setSignInOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [howItWorksOpen, setHowItWorksOpen] = useState(false);
  const [walletConnectOpen, setWalletConnectOpen] = useState(false);
  const [walletMenuOpen, setWalletMenuOpen] = useState(false);
  const [testnetOpen, setTestnetOpen] = useState(false);
  const isHome = location === "/";

  const TOUR_KEY = "cm_guided_tour_dismissed";
  const [tourOpen, setTourOpen] = useState(false);
  const [tourStep, setTourStep] = useState(0);
  const [tourMarketId, setTourMarketId] = useState<string | null>(null);
  const [anchorRect, setAnchorRect] = useState<DOMRect | null>(null);

  const { isConnected, address, walletName, walletIcon, disconnect } = useWallet();
  const desktopSearchRef = useRef<HTMLDivElement>(null);
  const mobileSearchRef = useRef<HTMLDivElement>(null);
  const mobileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const params = new URLSearchParams(search);
    if (params.get("focus") === "trade") return;
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [location, search]);

  useEffect(() => {
    try {
      const dismissed = localStorage.getItem(TOUR_KEY);
      if (!dismissed) setTourOpen(true);
    } catch {
      setTourOpen(true);
    }
  }, []);

  const tourSteps = useMemo(() => {
    return [
      {
        title: "Connect a wallet",
        body: "Use the Sign In button to connect your wallet.",
        route: null as string | null,
        getTarget: () => document.querySelector('[data-testid="btn-signup"]') as HTMLElement | null,
      },
      {
        title: "Open a market",
        body: "Click any market card to open the market page.",
        route: "/",
        getTarget: () => document.querySelector('[data-testid^="card-market-"]') as HTMLElement | null,
      },
      {
        title: "Choose YES or NO",
        body: "Pick a side using the YES/NO buttons.",
        route: tourMarketId ? `/markets/${tourMarketId}` : null,
        getTarget: () => document.querySelector('[data-testid="btn-side-yes"]') as HTMLElement | null,
      },
      {
        title: "Place your prediction",
        body: "Enter an amount and click the place prediction button.",
        route: tourMarketId ? `/markets/${tourMarketId}` : null,
        getTarget: () => document.querySelector('[data-testid="btn-place-position"]') as HTMLElement | null,
      },
      {
        title: "View your portfolio",
        body: "Open your wallet menu and go to My Portfolio.",
        route: null as string | null,
        getTarget: () =>
          (document.querySelector('[data-testid="btn-wallet-connected"]') as HTMLElement | null) ??
          (document.querySelector('[data-testid="btn-signup"]') as HTMLElement | null),
      },
    ];
  }, [tourMarketId]);

  const currentTour = tourSteps[tourStep] ?? null;

  useEffect(() => {
    if (!tourOpen || !currentTour) {
      setAnchorRect(null);
      return;
    }

    if (currentTour.route && location !== currentTour.route) {
      navigate(currentTour.route);
      return;
    }

    let cancelled = false;
    let attempts = 0;

    const findAndPosition = () => {
      if (cancelled) return;
      const el = currentTour.getTarget();
      if (!el) {
        attempts++;
        if (attempts < 30) setTimeout(findAndPosition, 200);
        return;
      }
      try {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      } catch {}
      const rect = el.getBoundingClientRect();
      setAnchorRect(rect);

      if (tourStep === 1 && !tourMarketId) {
        const firstCard = document.querySelector('[data-testid^="card-market-"]') as HTMLElement | null;
        const tid = firstCard?.getAttribute("data-testid") ?? "";
        const match = tid.match(/card-market-(\d+)/);
        if (match?.[1]) setTourMarketId(match[1]);
      }

      if (tourStep === 4 && isConnected) {
        setWalletMenuOpen(true);
      }
    };

    findAndPosition();
    const onResize = () => findAndPosition();
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onResize, { passive: true });
    return () => {
      cancelled = true;
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onResize);
    };
  }, [tourOpen, tourStep, currentTour, location, navigate, tourMarketId, isConnected]);

  const { data: searchData } = useListMarkets(
    { limit: 50 },
    ({ query: { enabled: searchQuery.length >= 2 } } as any)
  );
  const filteredResults = searchQuery.length >= 2
    ? (searchData?.markets ?? []).filter((m) =>
        m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.category.toLowerCase().includes(searchQuery.toLowerCase())
      ).slice(0, 6)
    : [];

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      const target = e.target as Node;
      if (
        desktopSearchRef.current && !desktopSearchRef.current.contains(target) &&
        mobileSearchRef.current && !mobileSearchRef.current.contains(target)
      ) {
        setSearchQuery("");
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const focusMobileSearch = useCallback(() => {
    mobileInputRef.current?.focus();
    mobileInputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, []);

  const searchResultDropdown = (results: typeof filteredResults, onSelect: () => void) => (
    <div className="absolute top-full left-0 right-0 mt-1 bg-card border border-border rounded-xl shadow-xl overflow-hidden z-50">
      {results.length === 0 ? (
        <div className="px-4 py-3 text-sm text-muted-foreground">No markets found for "{searchQuery}"</div>
      ) : (
        results.map((m) => {
          const odds = formatOdds(
            m.yesPoolSats,
            m.noPoolSats,
            (m as any).yesOddsChange ?? 0,
            (m as any).initialYesOdds ?? 50,
          );
          return (
            <Link key={m.id} href={`/markets/${m.id}`}>
              <div
                onClick={onSelect}
                className="px-4 py-3 hover:bg-muted flex items-center gap-3 cursor-pointer border-b border-border/40 last:border-0 transition-colors"
              >
                <span className="text-base shrink-0">
                  {m.category === "Sports" ? "⚽" :
                   m.category === "Politics" ? "🗳️" :
                   m.category === "Crypto Price" ? "₿" :
                   m.category === "Bitcoin" ? "₿" :
                   m.category === "DeFi" ? "🔗" : "📊"}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium line-clamp-1">{m.title}</div>
                  <div className="text-xs text-muted-foreground">{m.category}</div>
                </div>
                <span className="text-sm font-bold text-primary tabular-nums shrink-0">{odds.yes}%</span>
              </div>
            </Link>
          );
        })
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col overflow-x-hidden">
      {IS_CHIPNET && (
        <div className="hidden md:flex bg-yellow-500/10 border-b border-yellow-500/30 px-4 py-1.5 items-center justify-center gap-2">
          <FlaskConical className="w-3.5 h-3.5 text-yellow-400 shrink-0" />
          <span className="text-xs font-medium text-yellow-400">
            {NETWORK_LABEL}: Test network. BCH has no real value.
          </span>
          <a
            href="https://tbch.googol.cash/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-yellow-400/70 hover:text-yellow-400 underline underline-offset-2 transition-colors"
          >
            Get test BCH ↗
          </a>
        </div>
      )}

      <header className="border-b border-border bg-card sticky top-0 z-50">
        {/* Main header row */}
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center gap-3">
          <Link href="/" data-testid="nav-logo">
            <div className="flex items-center gap-2 cursor-pointer shrink-0">
              <img
                src="/logo.jpg"
                alt="CashMarket"
                className="w-7 h-7 rounded object-contain"
              />
              <span className="font-bold text-base tracking-tight hidden sm:inline">CashMarket</span>
              <button
                onClick={() => setTestnetOpen(true)}
                className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-yellow-500/10 text-yellow-500 border border-yellow-500/30 hover:bg-yellow-500/15 transition-colors"
                data-testid="badge-testnet"
                type="button"
              >
                TESTNET
              </button>
            </div>
          </Link>

          {/* Desktop search bar — hidden on mobile */}
          <div className="hidden md:flex flex-1 max-w-sm relative" ref={desktopSearchRef}>
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search markets..."
              data-testid="search-input"
              className="w-full bg-muted border border-border rounded-full pl-8 pr-4 py-1.5 text-sm focus:outline-none focus:border-primary/50 placeholder-muted-foreground"
            />
            {searchQuery.length >= 2 && searchResultDropdown(filteredResults, () => setSearchQuery(""))}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            {isConnected && address && (
              <NotificationPanel walletAddress={address} />
            )}

            <button
              onClick={() => setHowItWorksOpen(true)}
              data-testid="btn-how-it-works"
              className="hidden md:flex items-center gap-1.5 text-sm font-semibold px-3 py-1.5 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              <Info className="w-4 h-4" />
              <span>How it works</span>
            </button>

            {isConnected ? (
              <div className="relative">
                <button
                  onClick={() => setWalletMenuOpen((v) => !v)}
                  data-testid="btn-wallet-connected"
                  className="flex items-center gap-2 text-sm font-medium px-3 py-1.5 rounded-lg border border-primary/30 bg-primary/5 hover:bg-primary/10 transition-colors"
                >
                  <span className="w-2 h-2 rounded-full bg-green-400 shrink-0" />
                  {walletIcon ? (
                    <img src={walletIcon} alt={walletName ?? ""} className="w-4 h-4 rounded-full object-contain" />
                  ) : (
                    <Wallet className="w-4 h-4 text-primary" />
                  )}
                  <span className="hidden sm:inline font-mono text-xs text-primary">
                    {address ? truncateAddress(address, 8) : walletName}
                  </span>
                  <ChevronDown className="w-3 h-3 text-muted-foreground" />
                </button>

                {walletMenuOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setWalletMenuOpen(false)} />
                    <div className="absolute right-0 top-full mt-2 w-56 bg-card border border-border rounded-xl shadow-xl z-50 overflow-hidden">
                      <div className="px-4 py-3 border-b border-border">
                        <p className="text-xs text-muted-foreground">Connected wallet</p>
                        {walletName && <p className="text-sm font-semibold">{walletName}</p>}
                        {address && <p className="text-xs font-mono text-primary mt-0.5 break-all">{truncateAddress(address, 12)}</p>}
                      </div>
                      <Link href="/portfolio">
                        <button
                          onClick={() => setWalletMenuOpen(false)}
                          data-testid="btn-nav-portfolio"
                          className="w-full text-left px-4 py-2.5 text-sm hover:bg-muted transition-colors flex items-center gap-2"
                        >
                          <Wallet className="w-4 h-4 text-muted-foreground" />
                          My Portfolio
                        </button>
                      </Link>
                      <button
                        onClick={() => { disconnect(); setWalletMenuOpen(false); }}
                        data-testid="btn-disconnect-wallet"
                        className="w-full text-left px-4 py-2.5 text-sm text-red-400 hover:bg-red-500/10 transition-colors flex items-center gap-2"
                      >
                        <LogOut className="w-4 h-4" />
                        Disconnect
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <button
                onClick={() => setSignInOpen(true)}
                data-testid="btn-signup"
                className="bg-primary text-primary-foreground text-sm font-semibold px-4 py-1.5 rounded-lg hover:bg-primary/90 transition-colors"
              >
                Sign In
              </button>
            )}

            <button
              onClick={() => setMenuOpen(true)}
              data-testid="btn-hamburger"
              className="hidden md:flex p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Category tabs — desktop always, mobile only on home */}
        {isHome && (
          <div className="border-t border-border bg-card">
            <div className="max-w-7xl mx-auto px-4">
              <div className="relative">
                <div className="flex items-center gap-0 overflow-x-auto scrollbar-none scroll-smooth">
                  {CATEGORY_NAV.map((cat) => {
                    const isActive =
                      activeCat === cat.value ||
                      (cat.value === "trending" && (activeCat === "" || activeCat === "All")) ||
                      (cat.value === "Crypto" && ["Crypto", "Crypto Price", "Bitcoin", "DeFi"].includes(activeCat));
                    return (
                      <Link key={cat.value} href={`/?cat=${encodeURIComponent(cat.value)}`}>
                        <button
                          className={cn(
                            "shrink-0 px-4 py-2.5 text-sm font-medium transition-colors border-b-2 whitespace-nowrap",
                            isActive
                              ? "text-foreground border-primary font-semibold"
                              : "text-muted-foreground border-transparent hover:text-foreground hover:border-primary/40"
                          )}
                          data-testid={`cat-nav-${cat.label.toLowerCase()}`}
                        >
                          {cat.label}
                        </button>
                      </Link>
                    );
                  })}
                </div>
                <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-10 bg-gradient-to-l from-card to-transparent sm:hidden" />
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 w-full px-3 sm:px-6 py-6 pb-24 md:pb-6">
        {children}
      </main>

      {/* Desktop footer — hidden on mobile */}
      <footer className="hidden md:block border-t border-border pt-10 pb-8 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-3 gap-10 mb-10">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <img
                  src="/logo.jpg"
                  alt="CashMarket"
                  className="w-6 h-6 rounded object-contain"
                />
                <span className="font-bold text-base">CashMarket</span>
              </div>
              <p className="text-sm text-muted-foreground max-w-xs">The World's Most Transparent Prediction Market</p>
            </div>

            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-4">Support &amp; Social</p>
              <div className="space-y-3">
                {[
                  { label: "Documentation", href: "/docs" },
                  { label: "X (Twitter)", href: "https://x.com" },
                  { label: "Telegram", href: "https://t.me" },
                  { label: "Discord", href: "https://discord.com" },
                  { label: "Help Center", href: "/help" },
                  { label: "Contact us", href: "/help" },
                ].map((item) => (
                  item.href.startsWith("http") ? (
                    <a
                      key={item.label}
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block text-sm text-foreground hover:text-primary transition-colors"
                    >
                      {item.label}
                    </a>
                  ) : (
                    <Link key={item.label} href={item.href}>
                      <div className="text-sm text-foreground hover:text-primary transition-colors cursor-pointer">{item.label}</div>
                    </Link>
                  )
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-4">CashMarket</p>
              <div className="space-y-3">
                {[
                  { label: "Roadmap", href: "/roadmap" },
                  { label: "APIs", href: "/api-docs" },
                  { label: "Leaderboard", href: "/leaderboard" },
                  { label: "Litepaper", href: "/litepaper" },
                  { label: "Whitepaper", href: "/whitepaper" },
                  { label: "Activity", href: "/?cat=new" },
                  { label: "Terms of Use", href: "/terms" },
                  ...(ADMIN_ADDRESS && address?.toLowerCase() === ADMIN_ADDRESS
                    ? [{ label: "Admin", href: "/admin" }]
                    : []),
                ].map((item) => (
                  <Link key={item.label} href={item.href}>
                    <div className="text-sm text-foreground hover:text-primary transition-colors cursor-pointer">{item.label}</div>
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom bar */}
          <div className="flex items-center justify-between border-t border-border pt-6">
            <p className="text-xs text-muted-foreground">© 2026 CashMarket · <Link href="/terms"><span className="hover:text-foreground transition-colors cursor-pointer">Privacy</span></Link> · <Link href="/terms"><span className="hover:text-foreground transition-colors cursor-pointer">Terms of Use</span></Link> · <Link href="/help"><span className="hover:text-foreground transition-colors cursor-pointer">Help Center</span></Link></p>
            <button
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors border border-border rounded-full px-3 py-1.5"
            >
              Back to top <ArrowUp className="w-3 h-3" />
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile bottom tab bar */}
      <nav className="fixed bottom-0 inset-x-0 z-50 bg-card border-t border-border flex md:hidden safe-area-pb">
        <Link href="/" className="flex-1">
          <button
            className={cn(
              "w-full flex flex-col items-center gap-0.5 py-2.5 text-xs transition-colors",
              isHome && !["breaking", "new"].includes(activeCat)
                ? "text-primary"
                : "text-muted-foreground"
            )}
          >
            <Home className="w-5 h-5" />
            <span>Home</span>
          </button>
        </Link>

        <button
          onClick={focusMobileSearch}
          className="flex-1 flex flex-col items-center gap-0.5 py-2.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          <Search className="w-5 h-5" />
          <span>Search</span>
        </button>

        <Link href="/?cat=breaking" className="flex-1">
          <button
            className={cn(
              "w-full flex flex-col items-center gap-0.5 py-2.5 text-xs transition-colors",
              activeCat === "breaking" ? "text-primary" : "text-muted-foreground"
            )}
          >
            <Activity className="w-5 h-5" />
            <span>Breaking</span>
          </button>
        </Link>

        <button
          onClick={() => setMenuOpen(true)}
          className="flex-1 flex flex-col items-center gap-0.5 py-2.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          <MoreHorizontal className="w-5 h-5" />
          <span>More</span>
        </button>
      </nav>

      {signInOpen && (
        <SignInModal
          onClose={() => setSignInOpen(false)}
          onConnectWallet={() => { setSignInOpen(false); setWalletConnectOpen(true); }}
        />
      )}

      {menuOpen && (
        <HamburgerMenu
          onClose={() => setMenuOpen(false)}
          onLogin={() => { setMenuOpen(false); setSignInOpen(true); }}
          onSignup={() => { setMenuOpen(false); setSignInOpen(true); }}
        />
      )}

      {howItWorksOpen && (
        <HowItWorksModal
          onClose={() => setHowItWorksOpen(false)}
          onLogin={() => { setHowItWorksOpen(false); setSignInOpen(true); }}
          onSignup={() => { setHowItWorksOpen(false); setSignInOpen(true); }}
          onOpenWallet={() => { setHowItWorksOpen(false); setWalletConnectOpen(true); }}
        />
      )}

      {walletConnectOpen && (
        <WalletConnectModal onClose={() => setWalletConnectOpen(false)} />
      )}

      <Dialog open={testnetOpen} onOpenChange={setTestnetOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{NETWORK_LABEL}: Testnet</DialogTitle>
            <DialogDescription>
              This is a test network environment while things are building up.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 text-sm">
            <div className="rounded-lg border border-yellow-500/30 bg-yellow-500/10 px-3 py-2 text-yellow-600 dark:text-yellow-300">
              No stability guarantees. Expect bugs, downtime, and breaking changes.
            </div>

            <div className="space-y-2">
              <div className="font-semibold">Cautions</div>
              <div className="text-muted-foreground">
                1. Use a wallet you don&apos;t store money in.
              </div>
              <div className="text-muted-foreground">
                2. Your security relies on you. Verify addresses and transactions before you sign.
              </div>
              <div className="text-muted-foreground">
                3. Only use testnet BCH. It has no real value.
              </div>
            </div>

            <a
              href="https://tbch.googol.cash/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex text-sm text-primary hover:underline underline-offset-2"
            >
              Get test BCH ↗
            </a>
          </div>
        </DialogContent>
      </Dialog>

      {tourOpen && currentTour && anchorRect && (
        <div className="fixed inset-0 z-[60]">
          <div
            className="absolute inset-0 bg-black/60"
            onClick={() => {
              try {
                localStorage.setItem(TOUR_KEY, "1");
              } catch {}
              setTourOpen(false);
              setTourStep(0);
            }}
          />
          <div
            className="absolute rounded-xl border-2 border-primary shadow-[0_0_0_9999px_rgba(0,0,0,0.60)] pointer-events-none"
            style={{
              left: Math.max(0, anchorRect.left - 6),
              top: Math.max(0, anchorRect.top - 6),
              width: Math.max(0, anchorRect.width + 12),
              height: Math.max(0, anchorRect.height + 12),
            }}
          />

          <div
            className="absolute w-[min(420px,calc(100vw-24px))] rounded-2xl border border-border bg-card p-4 shadow-xl"
            style={{
              left: Math.min(
                Math.max(12, anchorRect.left),
                window.innerWidth - 12 - Math.min(420, window.innerWidth - 24),
              ),
              top: Math.min(anchorRect.bottom + 12, window.innerHeight - 12 - 180),
            }}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-semibold">{currentTour.title}</div>
                <div className="text-xs text-muted-foreground mt-1">
                  Step {tourStep + 1} of {tourSteps.length}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  try {
                    localStorage.setItem(TOUR_KEY, "1");
                  } catch {}
                  setTourOpen(false);
                  setTourStep(0);
                }}
                className="text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
              >
                Skip
              </button>
            </div>

            <div className="text-sm text-foreground/90 mt-3">{currentTour.body}</div>

            {tourStep === 4 && walletMenuOpen && (
              <div className="text-xs text-muted-foreground mt-2">
                Email signup isn&apos;t available yet.
              </div>
            )}

            <div className="mt-4 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setTourStep((s) => Math.max(0, s - 1))}
                disabled={tourStep === 0}
                className="px-3 py-2 rounded-lg text-sm font-semibold border border-border bg-muted/30 hover:bg-muted/50 transition-colors disabled:opacity-50 disabled:pointer-events-none"
              >
                Back
              </button>

              {tourStep < tourSteps.length - 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    if (tourStep === 1 && tourMarketId) {
                      navigate(`/markets/${tourMarketId}`);
                    } else if (tourStep === 4) {
                      navigate("/portfolio");
                    }
                    setTourStep((s) => Math.min(tourSteps.length - 1, s + 1));
                  }}
                  className="px-4 py-2 rounded-lg text-sm font-semibold bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
                >
                  Next
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    try {
                      localStorage.setItem(TOUR_KEY, "1");
                    } catch {}
                    setTourOpen(false);
                    setTourStep(0);
                  }}
                  className="px-4 py-2 rounded-lg text-sm font-semibold bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
                >
                  Done
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
