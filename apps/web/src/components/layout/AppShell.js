"use client";

import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useCurrentUser } from "@/lib/auth/useCurrentUser";
import { logout } from "@/lib/auth/session";
import SessionBootstrap from "@/components/auth/SessionBootstrap";
import {
  HomeIcon,
  ChartIcon,
  LayersIcon,
  BuildingIcon,
  ZapIcon,
  TrophyIcon,
  BellIcon,
  FlameIcon,
  LogOutIcon,
  MenuIcon,
  XIcon,
} from "@/components/ui/icons";

const NAV_GROUPS = [
  [
    { href: "/dashboard", label: "Dashboard", icon: HomeIcon },
    { href: "/progress", label: "Progress", icon: ChartIcon },
    { href: "/topics", label: "Topics", icon: LayersIcon },
  ],
  [
    { href: "/sheets", label: "Sheets", icon: BuildingIcon },
    { href: "/contests", label: "Contests", icon: ZapIcon },
    { href: "/leaderboard", label: "Leaderboards", icon: TrophyIcon },
  ],
];

const NOTICE_TEXT =
  "New: company-wise practice sheets for TCS, Infosys and Accenture are now live.";

function isActivePath(pathname, href) {
  return pathname === href || pathname.startsWith(href + "/");
}

function NoticeBar() {
  return (
    <div className="notice-bar" role="note">
      {NOTICE_TEXT}
    </div>
  );
}

function Avatar({ user, className = "" }) {
  if (user.avatar) {
    return (
      <img
        src={user.avatar}
        alt={user.name}
        className={`shrink-0 rounded-full object-cover ${className}`}
      />
    );
  }
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full bg-[#e4e4e0] font-sans font-medium text-ink ${className}`}
    >
      {user.initials}
    </span>
  );
}

export default function AppShell({ children }) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const { user: live, streak } = useCurrentUser();

  const user = {
    name: live?.displayName || "—",
    email: live?.email || "",
    initials: (live?.initials || "?").toUpperCase(),
    avatar: live?.avatarUrl,
  };
  const streakCount = streak ?? 0;

  const handleLogout = async () => {
    setDrawerOpen(false);
    setNoticeOpen(false);
    await logout().catch(() => {});
    window.location.href = "/login";
  };

  useEffect(() => {
    setDrawerOpen(false);
    setNoticeOpen(false);
  }, [pathname]);

  return (
    <div className="h-screen overflow-hidden bg-ascend-bg">
      <SessionBootstrap />

      {/* Desktop: slim icon rail + notice strip + centred editorial column */}
      <div className="hidden h-full lg:flex">
        <aside className="sticky top-0 flex h-screen w-16 shrink-0 flex-col items-center border-r border-mist bg-surface-soft py-4">
          <Link
            href="/"
            aria-label="Ascend home"
            className="mb-6 flex h-8 w-8 items-center justify-center rounded-lg bg-ink font-sans text-[12px] font-semibold leading-none text-white"
          >
            A
          </Link>

          <nav
            className="flex flex-1 flex-col items-center gap-1.5"
            aria-label="Primary"
          >
            {NAV_GROUPS.map((group, gi) => (
              <div key={gi} className="flex flex-col items-center gap-1.5">
                {gi > 0 && (
                  <span
                    className="my-2 h-px w-5 bg-mist"
                    aria-hidden="true"
                  />
                )}
                {group.map((item) => {
                  const Icon = item.icon;
                  const active = isActivePath(
                    pathname,
                    item.resolve || item.href,
                  );
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      data-tip={item.label}
                      aria-label={item.label}
                      aria-current={active ? "page" : undefined}
                      className={`rail-link flex h-9 w-9 items-center justify-center rounded-[10px] transition-colors ${
                        active
                          ? "bg-white text-ink shadow-[0_1px_2px_rgba(17,17,17,0.07),0_1px_1px_rgba(17,17,17,0.04)] ring-1 ring-black/5"
                          : "text-faint hover:bg-white/70 hover:text-ink"
                      }`}
                    >
                      <Icon className="h-[18px] w-[18px]" />
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>

          <div className="flex flex-col items-center gap-2.5">
            <div className="relative">
              <button
                type="button"
                onClick={() => setNoticeOpen((v) => !v)}
                data-tip="Notifications"
                aria-label="Notifications"
                aria-expanded={noticeOpen}
                className="rail-link flex h-9 w-9 items-center justify-center rounded-[10px] text-faint transition-colors hover:bg-white/70 hover:text-ink"
              >
                <BellIcon className="h-[18px] w-[18px]" />
              </button>
              {noticeOpen && (
                <div className="absolute bottom-0 left-[calc(100%+14px)] z-50 w-[270px] rounded-2xl border border-mist bg-white p-4 shadow-[0_18px_40px_-24px_rgba(17,17,17,0.35)]">
                  <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-faint">
                    Notifications
                  </p>
                  <p className="mt-2 text-[12px] leading-[1.6] text-ink">
                    {NOTICE_TEXT}
                  </p>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="mt-3 inline-flex items-center gap-1.5 text-[11px] text-muted-foreground transition-colors hover:text-ink"
                  >
                    <LogOutIcon className="h-3.5 w-3.5" />
                    Log out
                  </button>
                </div>
              )}
            </div>

            <Link
              href="/progress"
              data-tip={`${streakCount} day streak`}
              aria-label={`${streakCount} day streak`}
              className="rail-link flex h-9 min-w-9 items-center justify-center gap-1 rounded-[10px] px-2 text-faint transition-colors hover:bg-white/70 hover:text-ink"
            >
              <FlameIcon className="h-[17px] w-[17px]" />
              <span className="font-sans text-[11px] font-medium tabular-nums text-ink">
                {streakCount}
              </span>
            </Link>

            <Link
              href="/profile"
              data-tip={user.name}
              aria-label="Profile"
              className="rail-link rounded-full ring-2 ring-white"
            >
              <Avatar user={user} className="h-8 w-8 text-[11px]" />
            </Link>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <NoticeBar />
          <main className="min-h-0 flex-1 overflow-y-auto">
            <div className="px-6 py-10 xl:px-12 xl:py-12">
              <div className="editorial-column mx-auto w-full max-w-[900px]">
                {children}
              </div>
            </div>
          </main>
        </div>
      </div>

      {/* Mobile: top bar + editorial column + drawer */}
      <div className="flex h-full flex-col lg:hidden">
        <header className="sticky top-0 z-40 shrink-0 border-b border-mist bg-ascend-bg/95 backdrop-blur">
          <div className="flex h-14 items-center justify-between px-4">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface-soft hover:text-ink"
            >
              <MenuIcon className="h-5 w-5" />
            </button>
            <Link href="/" className="inline-flex items-center gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded-[5px] bg-ink font-sans text-[10px] font-semibold leading-none text-white">
                A
              </span>
              <span className="font-sans text-[13px] font-semibold tracking-[-0.02em] text-ink">
                Ascend
              </span>
            </Link>
            <Link href="/profile" aria-label="Profile">
              <Avatar user={user} className="h-7 w-7 text-[10px]" />
            </Link>
          </div>
        </header>

        <NoticeBar />

        <main className="min-h-0 flex-1 overflow-y-auto">
          <div className="px-4 py-7 sm:px-8 sm:py-10">
            <div className="editorial-column relative mx-auto w-full max-w-[900px]">
              {children}
            </div>
          </div>
        </main>
      </div>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setDrawerOpen(false)}
            className="absolute inset-0 bg-ink/25"
          />
          <aside className="absolute inset-y-0 left-0 flex w-[260px] flex-col border-r border-mist bg-ascend-bg">
            <div className="flex items-center justify-between px-5 pb-5 pt-5">
              <Link href="/" className="inline-flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-ink font-sans text-[11px] font-semibold leading-none text-white">
                  A
                </span>
                <span className="font-sans text-[14px] font-semibold tracking-[-0.02em] text-ink">
                  Ascend
                </span>
              </Link>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface-soft hover:text-ink"
              >
                <XIcon className="h-4 w-4" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-3" aria-label="Primary">
              {NAV_GROUPS.map((group, gi) => (
                <div
                  key={gi}
                  className={gi > 0 ? "mt-4 border-t border-mist pt-4" : ""}
                >
                  {group.map((item) => {
                    const Icon = item.icon;
                    const active = isActivePath(
                      pathname,
                      item.resolve || item.href,
                    );
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setDrawerOpen(false)}
                        aria-current={active ? "page" : undefined}
                        className={`flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] transition-colors ${
                          active
                            ? "bg-white font-medium text-ink shadow-[0_1px_2px_rgba(17,17,17,0.06)]"
                            : "text-muted-foreground hover:bg-surface-soft/60 hover:text-ink"
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        {item.label}
                      </Link>
                    );
                  })}
                </div>
              ))}
            </nav>

            <div className="border-t border-mist px-4 py-4">
              <div className="flex items-center gap-2.5">
                <Avatar user={user} className="h-8 w-8 text-[11px]" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-sans text-[12px] font-medium leading-tight text-ink">
                    {user.name}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] leading-tight text-muted-foreground">
                    <FlameIcon className="h-3 w-3" />
                    {streakCount} day streak
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label="Log out"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-surface-soft hover:text-ink"
                >
                  <LogOutIcon className="h-4 w-4" />
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
