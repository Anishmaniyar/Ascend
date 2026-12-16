import Link from "next/link";

const PRODUCT_LINKS = [
  { href: "#practice", label: "Practice" },
  { href: "#topics", label: "Topics" },
  { href: "#companies", label: "Companies" },
  { href: "#progress", label: "Progress" },
  { href: "#discussions", label: "Discussions" },
];

const LEGAL_LINKS = [
  { href: "#", label: "Privacy" },
  { href: "#", label: "Terms" },
  { href: "#", label: "Contact" },
];

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div className="site-footer__top">
          <div>
            <Link href="/" className="brand" aria-label="Ascend home">
              <span className="brand__mark">A</span>
              <span className="brand__name">Ascend</span>
            </Link>
            <p className="site-footer__blurb">
              A focused practice platform for placement aptitude — topics,
              company sheets and progress in one calm workspace.
            </p>
          </div>

          <nav className="site-footer__nav" aria-label="Product">
            {PRODUCT_LINKS.map((l) => (
              <Link key={l.label} href={l.href} className="site-footer__link">
                {l.label}
              </Link>
            ))}
          </nav>

          <nav className="site-footer__nav" aria-label="Legal">
            {LEGAL_LINKS.map((l) => (
              <Link key={l.label} href={l.href} className="site-footer__link">
                {l.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="site-footer__meta">
          <p>© 2026 Ascend</p>
          <p>Practice with purpose.</p>
        </div>

        <span className="site-footer__watermark" aria-hidden="true">
          ascend
        </span>
      </div>
    </footer>
  );
}
