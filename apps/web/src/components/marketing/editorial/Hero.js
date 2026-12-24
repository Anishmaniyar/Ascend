import Link from "next/link";
import Reveal from "./Reveal";
import { ArrowRightIcon } from "@/components/ui/icons";

export default function Hero() {
  return (
    <section className="hero hero--editorial">
      <div className="hero__inner">
        <Reveal>
          <h1 className="hero__title">
            Practice with purpose.
            <span className="hero__title-muted">Prepare with confidence.</span>
          </h1>
        </Reveal>

        <Reveal delay={90}>
          <p className="hero__sub">
            A focused aptitude practice platform for mastering topics, company
            tests, and the skills that matter.
          </p>
        </Reveal>

        <Reveal delay={170}>
          <div className="hero__actions">
            <Link href="/register" className="hero__cta">
              Start Practicing
              <ArrowRightIcon className="hero__cta-arrow" />
            </Link>
            <Link href="#features" className="hero__link">
              Explore features
              <ArrowRightIcon className="hero__link-arrow" />
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
