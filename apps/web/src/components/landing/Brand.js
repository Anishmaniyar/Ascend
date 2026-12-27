import Link from "next/link";
import Logo from "@/components/ui/Logo";

export default function Brand({ href = "/", tone = "default", tagline = true }) {
  return (
    <Link href={href} className={`lb-brand lb-brand--${tone}`} aria-label="Ascend home">
      <span className="lb-brand__tile">
        <Logo className="lb-brand__logo" />
      </span>
      <span className="lb-brand__text">
        <span className="lb-brand__name">Ascend</span>
        {tagline && (
          <span className="lb-brand__tag">Practice with purpose</span>
        )}
      </span>
    </Link>
  );
}
