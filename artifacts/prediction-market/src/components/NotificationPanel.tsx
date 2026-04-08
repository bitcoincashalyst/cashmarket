import { useState, useRef, useEffect, useCallback } from "react";
import { Bell, Check, CheckCheck, Settings, Zap, Trophy, BarChart2, X, BellOff } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  useGetNotifications,
  useMarkNotificationsRead,
  useMarkAllNotificationsRead,
  useGetNotificationPreferences,
  useUpdateNotificationPreferences,
} from "@workspace/api-client-react";
import type { Notification } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { getGetNotificationsQueryKey } from "@workspace/api-client-react";
import { Link } from "wouter";

interface Props {
  walletAddress: string;
}

const BROWSER_NOTIF_KEY = "cashmarket_browser_notifs";

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function NotificationIcon({ type }: { type: string }) {
  if (type === "market_won")
    return <Trophy className="w-4 h-4 text-yellow-400" />;
  if (type === "market_resolved")
    return <BarChart2 className="w-4 h-4 text-blue-400" />;
  return <Zap className="w-4 h-4 text-primary" />;
}

function Toggle({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <button
      onClick={onChange}
      className={cn(
        "relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors focus:outline-none",
        checked ? "bg-primary" : "bg-muted",
      )}
      role="switch"
      aria-checked={checked}
    >
      <span
        className={cn(
          "pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition-transform",
          checked ? "translate-x-4" : "translate-x-0",
        )}
      />
    </button>
  );
}

function PreferencesView({
  wallet,
  onBack,
  browserEnabled,
  browserPermission,
  onToggleBrowser,
}: {
  wallet: string;
  onBack: () => void;
  browserEnabled: boolean;
  browserPermission: NotificationPermission | "unsupported";
  onToggleBrowser: () => void;
}) {
  const { data: prefs } = useGetNotificationPreferences({ wallet });
  const { mutate: updatePrefs } = useUpdateNotificationPreferences();
  const queryClient = useQueryClient();

  const toggle = (key: "newMarkets" | "resolvedMarkets" | "wonMarkets") => {
    if (!prefs) return;
    updatePrefs(
      {
        data: {
          wallet,
          newMarkets: prefs.newMarkets,
          resolvedMarkets: prefs.resolvedMarkets,
          wonMarkets: prefs.wonMarkets,
          [key]: !prefs[key],
        },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: getGetNotificationsQueryKey({ wallet }),
          });
        },
      },
    );
  };

  const inAppItems = [
    {
      key: "newMarkets" as const,
      label: "New markets",
      description: "When a new market opens",
      icon: <Zap className="w-4 h-4 text-primary" />,
    },
    {
      key: "resolvedMarkets" as const,
      label: "Market resolved",
      description: "When your markets resolve",
      icon: <BarChart2 className="w-4 h-4 text-blue-400" />,
    },
    {
      key: "wonMarkets" as const,
      label: "Winning alerts",
      description: "When your positions pay out",
      icon: <Trophy className="w-4 h-4 text-yellow-400" />,
    },
  ];

  const browserDenied = browserPermission === "denied";
  const browserUnsupported = browserPermission === "unsupported";

  return (
    <div>
      <div className="flex items-center gap-2 px-4 py-3 border-b border-border">
        <button
          onClick={onBack}
          className="p-1 rounded hover:bg-muted transition-colors text-muted-foreground"
          aria-label="Back"
        >
          <X className="w-4 h-4" />
        </button>
        <span className="font-semibold text-sm">Notification settings</span>
      </div>

      <div className="p-4 space-y-4">
        {/* Browser / OS notifications */}
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">
            Browser alerts
          </p>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Bell className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
              <div>
                <div className="text-sm font-medium">
                  {browserUnsupported
                    ? "Browser alerts not supported"
                    : "Browser notifications"}
                </div>
                <div className="text-xs text-muted-foreground">
                  {browserDenied
                    ? "Blocked in browser — enable in site settings"
                    : browserUnsupported
                      ? "Your browser doesn't support push alerts"
                      : "Pop-up alerts even when panel is closed"}
                </div>
              </div>
            </div>
            {!browserUnsupported && !browserDenied && (
              <Toggle checked={browserEnabled} onChange={onToggleBrowser} />
            )}
            {browserDenied && (
              <BellOff className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
            )}
          </div>
        </div>

        <div className="border-t border-border" />

        {/* In-app notification types */}
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">
            In-app alerts
          </p>
          <div className="space-y-3">
            {inAppItems.map((item) => (
              <div
                key={item.key}
                className="flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-2.5">
                  <div className="mt-0.5 shrink-0">{item.icon}</div>
                  <div>
                    <div className="text-sm font-medium">{item.label}</div>
                    <div className="text-xs text-muted-foreground">
                      {item.description}
                    </div>
                  </div>
                </div>
                <Toggle
                  checked={prefs?.[item.key] ?? true}
                  onChange={() => toggle(item.key)}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function NotificationPanel({ walletAddress }: Props) {
  const [open, setOpen] = useState(false);
  const [showPrefs, setShowPrefs] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  const supportsNotifications =
    typeof window !== "undefined" && "Notification" in window;

  const [browserPermission, setBrowserPermission] = useState<
    NotificationPermission | "unsupported"
  >(supportsNotifications ? Notification.permission : "unsupported");

  const [browserEnabled, setBrowserEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem(BROWSER_NOTIF_KEY) === "true";
    } catch {
      return false;
    }
  });

  const seenIdsRef = useRef<Set<number>>(new Set());
  const initialLoadRef = useRef(true);

  const { data } = useGetNotifications(
    { wallet: walletAddress },
    ({ query: { refetchInterval: 30_000 } } as any),
  );

  const { mutate: markRead } = useMarkNotificationsRead();
  const { mutate: markAllRead } = useMarkAllNotificationsRead();

  const notifications = data?.notifications ?? [];
  const unreadCount = data?.unreadCount ?? 0;

  const fireBrowserNotification = useCallback(
    (n: Notification) => {
      if (!supportsNotifications) return;
      if (Notification.permission !== "granted") return;
      if (!browserEnabled) return;
      try {
        const notif = new window.Notification(n.title, {
          body: n.message,
          icon: "/favicon.ico",
          tag: `cashmarket-${n.id}`,
        });
        notif.onclick = () => {
          window.focus();
          notif.close();
        };
      } catch {
        // Ignore — some browsers block Notification from cross-origin iframes
      }
    },
    [supportsNotifications, browserEnabled],
  );

  useEffect(() => {
    if (!data) return;
    if (initialLoadRef.current) {
      notifications.forEach((n) => seenIdsRef.current.add(n.id));
      initialLoadRef.current = false;
      return;
    }
    const newOnes = notifications.filter(
      (n) => !n.read && !seenIdsRef.current.has(n.id),
    );
    newOnes.forEach((n) => {
      seenIdsRef.current.add(n.id);
      fireBrowserNotification(n);
    });
  }, [data, notifications, fireBrowserNotification]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
        setShowPrefs(false);
      }
    }
    if (open) document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  const invalidate = () =>
    queryClient.invalidateQueries({
      queryKey: getGetNotificationsQueryKey({ wallet: walletAddress }),
    });

  const handleMarkRead = (ids: number[]) => {
    markRead(
      { data: { wallet: walletAddress, ids } },
      { onSuccess: invalidate },
    );
  };

  const handleMarkAll = () => {
    markAllRead(
      { data: { wallet: walletAddress } },
      { onSuccess: invalidate },
    );
  };

  const handleNotificationClick = (n: Notification) => {
    if (!n.read) handleMarkRead([n.id]);
    setOpen(false);
    setShowPrefs(false);
  };

  const handleToggleBrowser = async () => {
    if (!supportsNotifications) return;

    if (!browserEnabled) {
      if (Notification.permission === "default") {
        const result = await Notification.requestPermission();
        setBrowserPermission(result);
        if (result === "granted") {
          setBrowserEnabled(true);
          localStorage.setItem(BROWSER_NOTIF_KEY, "true");
          new window.Notification("CashMarket alerts enabled", {
            body: "You'll now receive browser notifications for new and resolved markets.",
            icon: "/favicon.ico",
          });
        }
      } else if (Notification.permission === "granted") {
        setBrowserEnabled(true);
        localStorage.setItem(BROWSER_NOTIF_KEY, "true");
      }
    } else {
      setBrowserEnabled(false);
      localStorage.setItem(BROWSER_NOTIF_KEY, "false");
    }
  };

  return (
    <div className="relative" ref={panelRef}>
      <button
        onClick={() => { setOpen((v) => !v); setShowPrefs(false); }}
        className="relative p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground"
        aria-label="Notifications"
        data-testid="btn-notifications"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 flex items-center justify-center bg-primary text-primary-foreground text-[10px] font-bold rounded-full px-0.5 leading-none">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          className={
            "fixed left-2 right-2 top-16 w-auto max-w-none " +
            "sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80 sm:max-w-[calc(100vw-2rem)] " +
            "bg-card border border-border rounded-xl shadow-xl z-50 overflow-hidden"
          }
        >
          {showPrefs ? (
            <PreferencesView
              wallet={walletAddress}
              onBack={() => setShowPrefs(false)}
              browserEnabled={browserEnabled}
              browserPermission={browserPermission}
              onToggleBrowser={handleToggleBrowser}
            />
          ) : (
            <>
              <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                <span className="font-semibold text-sm">Notifications</span>
                <div className="flex items-center gap-1">
                  {unreadCount > 0 && (
                    <button
                      onClick={handleMarkAll}
                      title="Mark all as read"
                      className="p-1.5 rounded hover:bg-muted transition-colors text-muted-foreground"
                    >
                      <CheckCheck className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    onClick={() => setShowPrefs(true)}
                    title="Settings"
                    className="p-1.5 rounded hover:bg-muted transition-colors text-muted-foreground"
                  >
                    <Settings className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="overflow-y-auto max-h-[calc(100vh-9rem)] sm:max-h-80 scrollbar-none overscroll-contain">
                {notifications.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-10 text-muted-foreground gap-2">
                    <Bell className="w-8 h-8 opacity-30" />
                    <p className="text-sm">No notifications yet</p>
                  </div>
                ) : (
                  notifications.map((n) => {
                    const inner = (
                      <div
                        onClick={() => handleNotificationClick(n)}
                        className={cn(
                          "flex items-start gap-3 px-4 py-3 border-b border-border/40 last:border-0 cursor-pointer transition-colors",
                          n.read
                            ? "hover:bg-muted/50"
                            : "bg-primary/5 hover:bg-primary/10",
                        )}
                      >
                        <div className="mt-0.5 shrink-0">
                          <NotificationIcon type={n.type} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold">
                              {n.title}
                            </span>
                            <span className="text-[10px] text-muted-foreground shrink-0 tabular-nums">
                              {timeAgo(n.createdAt)}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                            {n.message}
                          </p>
                        </div>
                        {!n.read && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMarkRead([n.id]);
                            }}
                            className="shrink-0 p-1 rounded hover:bg-muted transition-colors text-primary mt-0.5"
                            title="Mark as read"
                          >
                            <Check className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    );

                    return n.marketId ? (
                      <Link key={n.id} href={`/markets/${n.marketId}`}>
                        {inner}
                      </Link>
                    ) : (
                      <div key={n.id}>{inner}</div>
                    );
                  })
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
