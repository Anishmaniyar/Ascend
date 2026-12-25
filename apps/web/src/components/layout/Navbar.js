"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { MenuIcon, XIcon } from "@/components/ui/icons";
import Button from "@/components/ui/Button";
import Logo from "@/components/ui/Logo";

const NAV_LINKS = [
  { href: "#features", label: "Features" },
  { href: "#tour", label: "Product Tour" },
  { href: "#faq", label: "FAQ" },
];

function Wordmark() {
  return (
    <Link href="/" className="brand" aria-label="Ascend home">
      <Logo className="brand__logo" />
      <span className="brand__name">Ascend</span>
    </Link>
  );
}

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    function handleScroll() {
      setScrolled(window.scrollY > 12);
    }
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header className={`public-header ${scrolled ? "is-scrolled" : ""}`}>
      <div className="public-header__inner">
        <Wordmark />

        <nav className="public-nav" aria-label="Primary">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="public-nav__link"
              aria-current={pathname === link.href ? "page" : undefined}
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="public-header__actions">
          <Button
            render={<Link href="/register" />}
            variant="primary"
            size="sm"
            className="hidden sm:inline-flex"
          >
            Start Practicing
          </Button>
          <div className="md:hidden">
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-label="Toggle menu"
              aria-expanded={open}
              className="icon-btn"
            >
              {open ? <XIcon className="h-4 w-4" /> : <MenuIcon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>

      {open && (
        <div className="public-header__mobile md:hidden">
          <nav className="flex flex-col" aria-label="Mobile">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="public-nav__link"
              >
                {link.label}
              </a>
            ))}
          </nav>
          <div className="mt-3 border-t border-mist pt-3">
            <Button
              render={<Link href="/register" onClick={() => setOpen(false)} />}
              variant="primary"
              size="md"
              className="w-full"
            >
              Start Practicing
            </Button>
          </div>
        </div>
      )}
    </header>
  );
}
