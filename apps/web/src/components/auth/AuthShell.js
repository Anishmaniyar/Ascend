import Link from "next/link";
import { GraduationCap, ShieldCheck } from "lucide-react";
import Logo from "@/components/ui/Logo";
import ThemeToggle from "@/components/ui/ThemeToggle";

export default function AuthShell({ variant = "learner", copy, children }) {
  const isAdmin = variant === "admin";
  const PortalIcon = isAdmin ? ShieldCheck : GraduationCap;

  return (
    <div className={`auth-shell auth-shell--${variant}`}>
      <aside className="auth-art">
        <div className="auth-art__pattern" aria-hidden="true" />
        <div className="auth-art__vignette" aria-hidden="true" />

        <div className="auth-art__top">
          <Link href="/" className="auth-art__brand" aria-label="Ascend home">
            <span className="auth-art__tile">
              <Logo className="auth-art__logo" />
            </span>
            <span>Ascend</span>
          </Link>
          <span className="auth-art__portal">
            <PortalIcon className="h-3.5 w-3.5" strokeWidth={1.8} />
            {copy.portal}
          </span>
        </div>

        <div className="auth-art__bottom">
          <p className="auth-art__eyebrow">
            <i aria-hidden="true" />
            {copy.artEyebrow}
          </p>
          <h1 className="auth-art__headline">
            {copy.artHeadline[0]}
            <span>{copy.artHeadline[1]}</span>
          </h1>
          <p className="auth-art__sub">{copy.artSub}</p>
        </div>
      </aside>

      <main className="auth-console">
        <ThemeToggle className="auth-console__toggle" />
        <div className="auth-console__inner">{children}</div>
      </main>
    </div>
  );
}
