import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DashboardShot } from "./product-shots";

export default function Hero() {
  return (
    <section className="lb-hero" id="top">
      <div className="lb-hero__glow" aria-hidden="true" />
      <div className="lb-container lb-hero__inner">
        <div className="lb-hero__copy">
          <p className="lb-eyebrow">Aptitude preparation, systematised</p>
          <h1 className="lb-hero__title">
            Prepare smarter.
            <span>Practice with purpose.</span>
          </h1>
          <p className="lb-hero__sub">
            Master aptitude topic by topic, practise through realistic timed
            sessions, and prepare for the companies you want to crack — all in
            one calm, measurable workspace.
          </p>
          <div className="lb-hero__actions">
            <Link href="/register" className="lb-btn lb-btn--primary">
              Start practising free
              <ArrowRight className="h-4 w-4" strokeWidth={1.8} />
            </Link>
            <a href="#how-it-works" className="lb-quiet-link">
              See how it works
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.8} />
            </a>
          </div>
        </div>

        <div className="lb-hero__stage">
          <div className="lb-hero__guide" aria-hidden="true">
            <span className="lb-guide-mark lb-guide-mark--tl">+ 00.01</span>
            <span className="lb-guide-mark lb-guide-mark--tr">+ 12.04</span>
            <span className="lb-guide-mark lb-guide-mark--bl">+ 04.02</span>
            <span className="lb-guide-mark lb-guide-mark--br">+ 16.05</span>
          </div>
          <div className="lb-hero__window">
            <DashboardShot />
          </div>
        </div>
      </div>
    </section>
  );
}
