"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useCurrentUser } from "@/lib/auth/useCurrentUser";
import { logout } from "@/lib/auth/session";
import SessionBootstrap from "@/components/auth/SessionBootstrap";
import {
  HomeIcon,
  FlameIcon,
  ClockIcon,
  BuildingIcon,
  TrophyIcon,
  ZapIcon,
  ChatIcon,
  UserIcon,
  LogOutIcon,
  MenuIcon,
  XIcon,
} from "@/components/ui/icons";
import Button from "@/components/ui/Button";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: HomeIcon },
  { href: "/progress", label: "Progress", icon: HomeIcon },
  { href: "/topics", label: "Topics", icon: HomeIcon },
  { href: "/sheets", label: "Sheets", icon: BuildingIcon },
  { href: "/leaderboard", label: "Leaderboards", icon: TrophyIcon },
  { href: "/contests", label: "Contests", icon: ZapIcon },
];

export function Wordmark({ className = "" }) {
  return (
    <Link
      href="/"
      className={`flex items-center gap-2 ${className}`}
      aria-label="Ascend home"
    >
      <span className="flex h-6 w-6 items-center justify-center rounded-[6px] bg-ink">
        <span className="font-sans text-[11px] font-semibold leading-none text-white">
          A
        </span>
      </span>
      <span className="font-sans text-[14px] font-semibold tracking-[-0.02em] text-ink">
        Ascend
      </span>
    </Link>
  );
}

export default function AppShell({ children }) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { user: live, streak } = useCurrentUser();

  const user = {
    name: live?.displayName || "—",
    email: live?.email || "",
    initials: (live?.initials || "?").toUpperCase(),
    avatar: live?.avatarUrl,
  };

  const handleLogout = async () => {
    setDrawerOpen(false);
    await logout().catch(() => {});
    window.location.href = "/login";
  };

  const isActive = (href) => pathname === href || pathname.startsWith(href + "/");

  const navList = (close) =>
    NAV.map((item) => {
      const Icon = item.icon;
      const active = isActive(item.href);
      return (
        <Link
          key={item.href}
          href={item.href}
          onClick={close}
          aria-current={active ? "page" : undefined}
          className={`flex items-center gap-3 rounded-xl border border-transparent px-4 py-2.5 text-left transition-colors ${
            active
              ? "bg-ink text-white shadow-sm"
              : "text-muted-foreground hover:bg-surface-soft hover:text-ink hover:border-mist"
          }`}
        >
          <Icon className="h-4 w-4 shrink-0" />
          <span className="font-sans text-[13px] font-medium">{item.label}</span>
        </Link>
      );
    });

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  return (
    <div className="min-h-screen bg-ascend-bg">
      <SessionBootstrap />

      {/* Desktop: left sidebar + content */}
      <div className="hidden lg:flex h-[calc(100vh)]">
        <aside className="shrink-0 w-[260px] border-r border-mist flex flex-col">
          <div className="p-6 border-b border-mist">
            <Wordmark className="mb-4" />
          </div>

          <nav className="flex-1 overflow-y-auto px-3 pb-4">
            {navList(() => {})}
          </nav>

          <div className="border-t border-mist p-4 bg-surface-soft">
            <div className="flex items-center gap-3 mb-4">
              {user.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.name}
                  className="h-10 w-10 shrink-0 rounded-xl object-cover"
                />
              ) : (
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink text-white font-sans text-lg font-semibold">
                  {user.initials}
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate font-sans text-[13px] font-medium text-ink">
                  {user.name}
                </p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {user.email}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="ml-auto text-slate hover:text-ink"
                aria-label="Log out"
              >
                <LogOutIcon className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-mist bg-surface px-3 py-2">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink text-white font-sans text-xs">
                <FlameIcon className="h-3 w-3" />
              </span>
              <div className="min-w-0">
                <p className="font-sans text-[12px] font-medium text-ink">
                  {streak ?? 0} day streak
                </p>
                <p className="text-[10px] text-muted-foreground">Keep it up</p>
              </div>
            </div>
          </div>
        </aside>

        <main className="flex-1 overflow-y-auto bg-ascend-bg">
          <div className="page-wrapper">{children}</div>
        </main>
      </div>

      {/* Mobile: top bar + drawer */}
      <header className="lg:hidden sticky top-0 z-40 border-b border-mist bg-surface/95 backdrop-blur">
        <div className="flex items-center justify-between gap-4 px-4 py-4">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
            className="icon-btn"
          >
            <MenuIcon className="h-5 w-5" />
          </button>
          <Wordmark className="flex-1 justify-center" />
          <div className="h-5 w-5" />
        </div>
      </header>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setDrawerOpen(false)}
            className="absolute inset-0 bg-ink/40"
          />
          <aside className="absolute inset-y-0 left-0 flex w-[260px] flex-col border-r border-mist bg-surface">
            <div className="flex items-center justify-between gap-4 p-6">
              <Wordmark />
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
                className="text-slate"
              >
                <XIcon className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 pb-4">
              {navList(() => setDrawerOpen(false))}
            </nav>
            <div className="border-t border-mist p-4">
              <div className="flex items-center gap-3 mb-4">
                {user.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name}
                    className="h-10 w-10 shrink-0 rounded-xl object-cover"
                  />
                ) : (
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink text-white font-sans text-lg font-semibold">
                    {user.initials}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="truncate font-sans text-[13px] font-medium text-ink">
                    {user.name}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {user.email}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="ml-auto text-slate hover:text-ink"
                  aria-label="Log out"
                >
                  <LogOutIcon className="h-4 w-4" />
                </button>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-mist bg-surface px-3 py-2">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink text-white font-sans text-xs">
                  <FlameIcon className="h-3 w-3" />
                </span>
                <div className="min-w-0">
                  <p className="font-sans text-[12px] font-medium text-ink">
                    {streak ?? 0} day streak
                  </p>
                  <p className="text-[10px] text-muted-foreground">Keep it up</p>
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
