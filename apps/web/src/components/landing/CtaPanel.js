import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function CtaPanel() {
  return (
    <section className="lb-section lb-section--cta">
      <div className="lb-container">
        <div className="lb-cta">
          <div className="lb-cta__glow" aria-hidden="true" />
          <div className="lb-cta__inner">
            <p className="lb-eyebrow">Start today</p>
            <h2 className="lb-cta__title">
              Your next practice session is waiting.
            </h2>
            <p className="lb-cta__sub">
              Create a free account, pick a topic and begin building a record
              you can actually see — one focused session at a time.
            </p>
            <div className="lb-cta__actions">
              <Link href="/register" className="lb-btn lb-btn--primary">
                Get started free
                <ArrowRight className="h-4 w-4" strokeWidth={1.8} />
              </Link>
              <Link href="/login" className="lb-btn lb-btn--secondary">
                Sign in
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
