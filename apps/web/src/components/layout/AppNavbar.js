"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useRef, useEffect } from "react";
import {
  Bell,
  Flame,
  ChevronDown,
  LogOut,
  Settings,
  BarChart3,
  LayoutDashboard,
  Award,
} from "lucide-react";
import { useCurrentUser } from "@/lib/auth/useCurrentUser";
import { logout } from "@/lib/auth/session";
import ThemeToggle from "@/components/ui/ThemeToggle";

const NAV_LINKS = [
  { href: "/topics", label: "Topics" },
  { href: "/sheets", label: "Sheets" },
  { href: "/leaderboard", label: "Leaderboards" },
  { href: "/contests", label: "Contests" },
];

const PROFILE_MENU = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/progress", label: "Progress", icon: BarChart3 },
  { href: "/badges", label: "Badges", icon: Award },
  { href: "/settings", label: "Settings", icon: Settings },
];

export default function AppNavbar() {
  const pathname = usePathname();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  const { user: live, streak } = useCurrentUser();
  const user = {
    name: live?.displayName || "…",
    email: live?.email || "",
    initials: live?.initials || "?",
  };

  const handleLogout = async () => {
    setDropdownOpen(false);
    await logout().catch(() => {});
    window.location.href = "/login";
  };

  useEffect(() => {
    function handleClick(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    }
    function handleKey(e) {
      if (e.key === "Escape") setDropdownOpen(false);
    }
    if (dropdownOpen) {
      document.addEventListener("mousedown", handleClick);
      document.addEventListener("keydown", handleKey);
      return () => {
        document.removeEventListener("mousedown", handleClick);
        document.removeEventListener("keydown", handleKey);
      };
    }
  }, [dropdownOpen]);

  return (
    <header className="app-topbar">
      <div className="app-topbar__inner">
        <div className="app-topbar__left">
          <div className="brand" aria-label="Ascend">
            <span className="brand__mark">A</span>
            <span className="brand__name">Ascend</span>
          </div>

          <nav className="app-nav" aria-label="Primary">
            {NAV_LINKS.map((link) => {
              const active = pathname === link.href || pathname.startsWith(link.href + "/");
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`app-nav__link ${active ? "is-active" : "text-steel hover:text-graphite"}`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="app-topbar__right">
          <div className="hidden sm:block">
            <button
              type="button"
              aria-label="Notifications"
              className="icon-btn relative"
            >
              <Bell className="h-[18px] w-[18px]" />
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-ember" />
            </button>
          </div>

          <ThemeToggle />

          <div className="hidden items-center gap-1.5 rounded-full px-2.5 py-1.5 text-steel sm:flex">
            <Flame className="h-4 w-4 text-ember" />
            <span className="font-inter text-[13px] font-medium tabular-nums text-graphite">
              {streak ?? 0}
            </span>
          </div>

          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setDropdownOpen((v) => !v)}
              aria-label="Profile menu"
              aria-expanded={dropdownOpen}
              className="flex items-center gap-1 rounded-full p-0.5 transition-colors hover:bg-ash"
            >
              <span className="avatar">{user.initials}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-slate transition-transform duration-200 ${
                  dropdownOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {dropdownOpen && (
              <div className="dropdown-panel absolute right-0 top-full z-50 mt-2 w-56 rounded-cards border border-mist bg-canvas py-1.5 shadow-[var(--shadow-md)]">
                <div className="border-b border-mist px-4 py-3">
                  <p className="truncate font-inter text-[14px] font-medium tracking-[-0.02em] text-graphite">
                    {user.name}
                  </p>
                  <p className="truncate text-[12px] text-slate">{user.email}</p>
                </div>

                <div className="py-1.5">
                  {PROFILE_MENU.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setDropdownOpen(false)}
                        className="flex items-center gap-3 px-4 py-2 font-inter text-[13px] text-graphite transition-colors hover:bg-ash"
                      >
                        <Icon className="h-4 w-4 text-slate" />
                        {item.label}
                      </Link>
                    );
                  })}
                </div>

                <div className="border-t border-mist pt-1.5">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-3 px-4 py-2 font-inter text-[13px] text-danger transition-colors hover:bg-ash"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile nav */}
      <div className="app-topbar__mobile md:hidden">
        {NAV_LINKS.map((link) => {
          const active = pathname === link.href || pathname.startsWith(link.href + "/");
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={`app-nav__link ${active ? "is-active" : "text-steel hover:text-graphite"}`}
            >
              {link.label}
            </Link>
          );
        })}
      </div>
    </header>
  );
}
