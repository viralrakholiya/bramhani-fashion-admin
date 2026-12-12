"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  Loader2,
  LogOut,
  Menu as MenuIcon,
  Moon,
  Package,
  Search,
  ShoppingBag,
  Sun,
  User,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui";
import { cn } from "@/lib/utils";
import type { NavItem } from "@/config/navigation";
import type { SessionRole } from "@/lib/session-token";
import type { GlobalSearchResults } from "@/services/search";
import { logoutAction } from "@/app/(auth)/login/actions";
import { NavIcon } from "./Sidebar";

interface TopbarProps {
  admin: {
    name: string;
    email: string;
    role: SessionRole;
  };
  navItems: NavItem[];
  onOpenMobileNav: () => void;
}

const ROLE_BADGE_VARIANT = {
  OWNER: "accent",
  MANAGER: "info",
  STAFF: "neutral",
} as const;

const THEME_EVENT = "admin-theme-change";

function subscribeTheme(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(THEME_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(THEME_EVENT, callback);
  };
}

function getThemeSnapshot(): boolean {
  const saved = localStorage.getItem("admin_theme");
  return (
    saved === "dark" ||
    (!saved && window.matchMedia("(prefers-color-scheme: dark)").matches)
  );
}

const EMPTY_RESULTS: GlobalSearchResults = {
  products: [],
  orders: [],
  customers: [],
};

export function Topbar({ admin, navItems, onOpenMobileNav }: TopbarProps) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = React.useState("");
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [searching, setSearching] = React.useState(false);
  const [remoteResults, setRemoteResults] =
    React.useState<GlobalSearchResults>(EMPTY_RESULTS);
  const [userMenuOpen, setUserMenuOpen] = React.useState(false);
  const isDark = React.useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    () => false
  );
  const [loggingOut, setLoggingOut] = React.useState(false);

  const searchRef = React.useRef<HTMLDivElement>(null);
  const userMenuRef = React.useRef<HTMLDivElement>(null);
  const searchInputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
  }, [isDark]);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchOpen(true);
      } else if (e.key === "Escape") {
        setSearchOpen(false);
        setUserMenuOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (
        searchRef.current &&
        !searchRef.current.contains(e.target as Node)
      ) {
        setSearchOpen(false);
      }
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(e.target as Node)
      ) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onClickOutside);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, []);

  React.useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(q)}`,
          { signal: controller.signal }
        );
        if (res.ok) {
          const data = (await res.json()) as GlobalSearchResults;
          setRemoteResults(data);
        }
      } catch {
        // Ignore aborted requests
      } finally {
        setSearching(false);
      }
    }, 220);

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [searchQuery]);

  const toggleTheme = () => {
    const next = !isDark;
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("admin_theme", next ? "dark" : "light");
    window.dispatchEvent(new Event(THEME_EVENT));
  };

  const filteredItems = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return navItems.slice(0, 6);
    return navItems.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q)
    );
  }, [navItems, searchQuery]);

  const displayedRemote =
    searchQuery.trim().length < 2 ? EMPTY_RESULTS : remoteResults;

  const hasRemoteResults =
    displayedRemote.products.length > 0 ||
    displayedRemote.orders.length > 0 ||
    displayedRemote.customers.length > 0;

  const navigateTo = (href: string) => {
    setSearchOpen(false);
    setSearchQuery("");
    router.push(href);
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    await logoutAction();
  };

  const initials = admin.name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-admin-border bg-admin-surface/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-admin-surface/85 sm:px-6">
      <div className="flex flex-1 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label="Open navigation menu"
          className="inline-flex h-9 w-9 items-center justify-center rounded-admin-md border border-admin-border bg-admin-surface text-admin-fg-muted hover:bg-admin-surface-hover hover:text-admin-fg lg:hidden cursor-pointer"
        >
          <MenuIcon className="h-4 w-4" />
        </button>

        <div ref={searchRef} className="relative w-full max-w-md">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-admin-fg-subtle"
            aria-hidden="true"
          />
          <input
            ref={searchInputRef}
            type="search"
            value={searchQuery}
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => {
              const val = e.target.value;
              setSearchQuery(val);
              if (val.trim().length < 2) {
                setRemoteResults(EMPTY_RESULTS);
                setSearching(false);
              }
              setSearchOpen(true);
            }}
            placeholder="Search modules, products, orders, customers... (⌘K)"
            aria-label="Global admin search"
            className="h-9 w-full rounded-admin-md border border-admin-border bg-admin-surface-muted/60 pl-9 pr-8 text-sm text-admin-fg placeholder:text-admin-fg-subtle transition-colors focus:border-admin-ring focus:bg-admin-surface focus:outline-none"
          />
          {searching && (
            <Loader2 className="absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-admin-fg-subtle" />
          )}

          {searchOpen && (
            <div className="absolute left-0 right-0 top-full mt-1.5 max-h-96 overflow-y-auto rounded-admin-lg border border-admin-border bg-admin-surface shadow-admin-lg divide-y divide-admin-border">
              {filteredItems.length > 0 && (
                <div className="py-1">
                  <p className="px-3.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-admin-fg-subtle">
                    Modules
                  </p>
                  {filteredItems.map((item) => (
                    <button
                      key={item.href}
                      type="button"
                      onClick={() => navigateTo(item.href)}
                      className="flex w-full items-center justify-between px-3.5 py-2 text-left text-sm text-admin-fg transition-colors hover:bg-admin-surface-hover cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5">
                        <NavIcon
                          name={item.icon}
                          className="h-4 w-4 text-admin-fg-subtle"
                        />
                        <span>{item.label}</span>
                      </span>
                      <span className="text-[11px] text-admin-fg-subtle">
                        {item.group}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {displayedRemote.products.length > 0 && (
                <div className="py-1">
                  <p className="px-3.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-admin-fg-subtle">
                    Products
                  </p>
                  {displayedRemote.products.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => navigateTo(p.href)}
                      className="flex w-full items-center justify-between gap-2 px-3.5 py-2 text-left text-sm text-admin-fg transition-colors hover:bg-admin-surface-hover cursor-pointer"
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Package className="h-4 w-4 shrink-0 text-admin-fg-subtle" />
                        <span className="truncate">{p.title}</span>
                      </span>
                      {p.sku && (
                        <span className="shrink-0 font-mono text-[11px] text-admin-fg-subtle">
                          {p.sku}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}

              {displayedRemote.orders.length > 0 && (
                <div className="py-1">
                  <p className="px-3.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-admin-fg-subtle">
                    Orders
                  </p>
                  {displayedRemote.orders.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => navigateTo(o.href)}
                      className="flex w-full items-center justify-between gap-2 px-3.5 py-2 text-left text-sm text-admin-fg transition-colors hover:bg-admin-surface-hover cursor-pointer"
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <ShoppingBag className="h-4 w-4 shrink-0 text-admin-fg-subtle" />
                        <span className="truncate">
                          #{o.orderNumber} · {o.subtitle}
                        </span>
                      </span>
                      <Badge variant="neutral">{o.status}</Badge>
                    </button>
                  ))}
                </div>
              )}

              {displayedRemote.customers.length > 0 && (
                <div className="py-1">
                  <p className="px-3.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-admin-fg-subtle">
                    Customers
                  </p>
                  {displayedRemote.customers.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => navigateTo(c.href)}
                      className="flex w-full items-center justify-between gap-2 px-3.5 py-2 text-left text-sm text-admin-fg transition-colors hover:bg-admin-surface-hover cursor-pointer"
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Users className="h-4 w-4 shrink-0 text-admin-fg-subtle" />
                        <span className="truncate">{c.name}</span>
                      </span>
                      <span className="truncate text-[11px] text-admin-fg-subtle">
                        {c.subtitle}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {filteredItems.length === 0 && !hasRemoteResults && !searching && (
                <p className="px-3.5 py-3 text-xs text-admin-fg-muted">
                  No matching modules or records found.
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
          title={isDark ? "Switch to light mode" : "Switch to dark mode"}
          className="inline-flex h-9 w-9 items-center justify-center rounded-admin-md border border-admin-border bg-admin-surface text-admin-fg-muted transition-colors hover:bg-admin-surface-hover hover:text-admin-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-ring cursor-pointer"
        >
          {isDark ? (
            <Sun className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Moon className="h-4 w-4" aria-hidden="true" />
          )}
        </button>

        <div ref={userMenuRef} className="relative">
          <button
            type="button"
            onClick={() => setUserMenuOpen((prev) => !prev)}
            aria-expanded={userMenuOpen}
            aria-haspopup="menu"
            className={cn(
              "inline-flex items-center gap-2 rounded-admin-md border border-admin-border bg-admin-surface px-2.5 py-1.5 text-sm transition-colors hover:bg-admin-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-ring cursor-pointer"
            )}
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-admin-primary text-[11px] font-semibold text-admin-primary-fg">
              {initials || "A"}
            </span>
            <span className="hidden sm:inline max-w-[120px] truncate font-medium text-admin-fg">
              {admin.name}
            </span>
            <Badge
              variant={ROLE_BADGE_VARIANT[admin.role]}
              className="hidden md:inline-flex"
            >
              {admin.role}
            </Badge>
            <ChevronDown
              className="h-3.5 w-3.5 text-admin-fg-subtle"
              aria-hidden="true"
            />
          </button>

          {userMenuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-1.5 w-60 overflow-hidden rounded-admin-lg border border-admin-border bg-admin-surface shadow-admin-lg"
            >
              <div className="border-b border-admin-border px-3.5 py-2.5">
                <p className="truncate text-sm font-medium text-admin-fg">
                  {admin.name}
                </p>
                <p className="truncate text-xs text-admin-fg-muted">
                  {admin.email}
                </p>
              </div>
              <div className="p-1">
                <Link
                  href="/profile"
                  role="menuitem"
                  onClick={() => setUserMenuOpen(false)}
                  className="flex items-center gap-2 rounded-admin-md px-3 py-2 text-sm text-admin-fg transition-colors hover:bg-admin-surface-hover"
                >
                  <User className="h-4 w-4 text-admin-fg-muted" />
                  <span>Profile & Password</span>
                </Link>
                <button
                  type="button"
                  role="menuitem"
                  disabled={loggingOut}
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2 rounded-admin-md px-3 py-2 text-left text-sm text-admin-danger transition-colors hover:bg-admin-danger-bg/60 disabled:opacity-50 cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  <span>{loggingOut ? "Signing out..." : "Sign out"}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
