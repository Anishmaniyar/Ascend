"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Menu, X } from "lucide-react";
import Brand from "./Brand";
import ThemeToggle from "@/components/ui/ThemeToggle";

const LINKS = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#learners", label: "For learners" },
  { href: "#teams", label: "For placement cells" },
  { href: "#loop", label: "The loop" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <header className={`lb-header${scrolled ? " is-scrolled" : ""}`}>
        <div className="lb-header__inner">
          <Brand />

          <nav className="lb-nav" aria-label="Primary">
            {LINKS.map((link) => (
              <a key={link.href} href={link.href} className="lb-nav__link">
                {link.label}
              </a>
            ))}
          </nav>

          <div className="lb-header__actions">
            <ThemeToggle />
            <Link href="/login" className="lb-ghost-link">
              Sign in
            </Link>
            <Link href="/register" className="lb-btn lb-btn--primary lb-btn--sm">
              Get started
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.8} />
            </Link>
            <button
              type="button"
              className="lb-menu-btn"
              aria-label="Open menu"
              aria-expanded={open}
              onClick={() => setOpen(true)}
            >
              <Menu className="h-4 w-4" strokeWidth={1.8} />
            </button>
          </div>
        </div>
      </header>

      {open && (
        <div className="lb-drawer" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="lb-drawer__top">
            <Brand />
            <button
              type="button"
              className="lb-menu-btn"
              aria-label="Close menu"
              onClick={() => setOpen(false)}
            >
              <X className="h-4 w-4" strokeWidth={1.8} />
            </button>
          </div>
          <nav className="lb-drawer__nav" aria-label="Mobile">
            {LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="lb-drawer__link"
                onClick={() => setOpen(false)}
              >
                <span>{link.label}</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.6} />
              </a>
            ))}
          </nav>
          <div className="lb-drawer__foot">
            <ThemeToggle />
            <div className="lb-drawer__actions">
              <Link
                href="/login"
                className="lb-btn lb-btn--secondary"
                onClick={() => setOpen(false)}
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="lb-btn lb-btn--primary"
                onClick={() => setOpen(false)}
              >
                Get started
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.8} />
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
