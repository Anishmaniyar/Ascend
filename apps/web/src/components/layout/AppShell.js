"use client";

import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useCurrentUser } from "@/lib/auth/useCurrentUser";
import { logout } from "@/lib/auth/session";
import SessionBootstrap from "@/components/auth/SessionBootstrap";
import Logo from "@/components/ui/Logo";
import ThemeToggle from "@/components/ui/ThemeToggle";
import {
  HomeIcon,
  ChartIcon,
  LayersIcon,
  BuildingIcon,
  ZapIcon,
  TrophyIcon,
  ChatIcon,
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
    { href: "/discussions", label: "Discussions", icon: ChatIcon },
  ],
];

function isActivePath(pathname, href) {
  return pathname === href || pathname.startsWith(href + "/");
}

function isUsableAvatar(url) {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    if (!["http:", "https:"].includes(parsed.protocol)) return false;
    if (parsed.hostname === "dicebear.com") return false;
    return parsed.pathname !== "/" && parsed.pathname !== "";
  } catch {
    return false;
  }
}

function Avatar({ user, className = "" }) {
  const [failed, setFailed] = useState(false);
  const showImage = isUsableAvatar(user.avatar) && !failed;

  if (showImage) {
    return (
      <img
        key={user.avatar}
        src={user.avatar}
        alt={user.name}
        onError={() => setFailed(true)}
        className={`shrink-0 rounded-full object-cover ${className}`}
      />
    );
  }
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full bg-accent-soft font-sans font-medium text-accent-deep ${className}`}
    >
      {user.initials}
    </span>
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
  const streakCount = streak ?? 0;

  const handleLogout = async () => {
    setDrawerOpen(false);
    await logout().catch(() => {});
    window.location.href = "/login";
  };

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  return (
    <div className="h-screen overflow-hidden bg-ground text-ink">
      <SessionBootstrap />

      {/* Desktop: slim icon rail + centred workspace column */}
      <div className="hidden h-full lg:flex">
        <aside className="sticky top-0 flex h-screen w-16 shrink-0 flex-col items-center border-r border-line bg-surface py-4">
          <Link
            href="/"
            aria-label="Ascend home"
            className="mb-6 flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-ground text-ink shadow-[var(--shadow-sm)]"
          >
            <Logo className="h-5 w-5" />
          </Link>

          <nav
            className="flex flex-1 flex-col items-center gap-1.5"
            aria-label="Primary"
          >
            {NAV_GROUPS.map((group, gi) => (
              <div key={gi} className="flex flex-col items-center gap-1.5">
                {gi > 0 && (
                  <span
                    className="my-2 h-px w-5 bg-line"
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
                      className={`rail-link flex h-9 w-9 items-center justify-center rounded-[10px] border transition-colors ${
                        active
                          ? "border-line bg-ground text-ink shadow-[var(--shadow-sm)]"
                          : "border-transparent text-muted hover:bg-ground hover:text-ink"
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
            <ThemeToggle />
            <Link
              href="/progress"
              data-tip={`${streakCount} day streak`}
              aria-label={`${streakCount} day streak`}
              className="rail-link flex h-9 min-w-9 items-center justify-center gap-1 rounded-[10px] px-2 text-muted transition-colors hover:bg-ground hover:text-ink"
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
              className="rail-link flex rounded-full ring-2 ring-ground"
            >
              <Avatar user={user} className="h-8 w-8 text-[11px]" />
            </Link>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <main className="min-h-0 flex-1 overflow-y-auto">
            <div className="px-6 py-8 xl:px-10 xl:py-10">
              <div className="editorial-column mx-auto w-full max-w-[1120px]">
                {children}
              </div>
            </div>
          </main>
        </div>
      </div>

      {/* Mobile: top bar + content + drawer */}
      <div className="flex h-full flex-col lg:hidden">
        <header className="sticky top-0 z-40 shrink-0 border-b border-line bg-ground/95 backdrop-blur">
          <div className="flex h-14 items-center justify-between px-4">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-surface hover:text-ink"
            >
              <MenuIcon className="h-5 w-5" />
            </button>
            <Link href="/" className="inline-flex items-center gap-2">
              <Logo className="h-5 w-5 text-ink" />
              <span className="font-sans text-[13px] font-semibold tracking-[-0.02em] text-ink">
                Ascend
              </span>
            </Link>
            <div className="flex items-center gap-1">
              <ThemeToggle />
              <Link href="/profile" aria-label="Profile">
                <Avatar user={user} className="h-7 w-7 text-[10px]" />
              </Link>
            </div>
          </div>
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto">
          <div className="px-4 py-6 sm:px-8 sm:py-8">
            <div className="editorial-column relative mx-auto w-full max-w-[1120px]">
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
          <aside className="absolute inset-y-0 left-0 flex w-[260px] flex-col border-r border-line bg-ground">
            <div className="flex items-center justify-between border-b border-line px-5 pb-4 pt-5">
              <Link href="/" className="inline-flex items-center gap-2">
                <Logo className="h-6 w-6 text-ink" />
                <span className="font-sans text-[14px] font-semibold tracking-[-0.02em] text-ink">
                  Ascend
                </span>
              </Link>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-muted hover:bg-surface hover:text-ink"
              >
                <XIcon className="h-4 w-4" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Primary">
              {NAV_GROUPS.map((group, gi) => (
                <div
                  key={gi}
                  className={gi > 0 ? "mt-4 border-t border-line pt-4" : ""}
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
                        className={`flex items-center gap-3 rounded-lg border px-3 py-2 text-[13px] transition-colors ${
                          active
                            ? "border-line bg-surface font-medium text-ink shadow-[var(--shadow-sm)]"
                            : "border-transparent text-muted hover:bg-surface/60 hover:text-ink"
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

            <div className="border-t border-line px-4 py-4">
              <div className="flex items-center gap-2.5">
                <Link href="/profile" aria-label="View profile" onClick={() => setDrawerOpen(false)}>
                  <Avatar user={user} className="h-8 w-8 text-[11px]" />
                </Link>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-sans text-[12px] font-medium leading-tight text-ink">
                    {user.name}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] leading-tight text-muted">
                    <FlameIcon className="h-3 w-3" />
                    {streakCount} day streak
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label="Log out"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface hover:text-ink"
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
