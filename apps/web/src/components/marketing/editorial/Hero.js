import Link from "next/link";
import Button from "@/components/ui/Button";
import Reveal from "./Reveal";
import { HeroPreview, HeroThumbnails } from "./HeroPreview";

export default function Hero() {
  return (
    <section className="hero">
      <div className="hero__glow" aria-hidden="true" />
      <div className="hero__inner">
        <Reveal>
          <p className="eyebrow">Built for placement preparation</p>
        </Reveal>

        <Reveal delay={80}>
          <h1 className="hero__title">
            Practice with purpose.
            <span className="hero__title-muted">Prepare with confidence.</span>
          </h1>
        </Reveal>

        <Reveal delay={140}>
          <p className="hero__sub">
            A focused aptitude practice platform for mastering topics, company
            tests, and the skills that matter.
          </p>
        </Reveal>

        <Reveal delay={200}>
          <div className="hero__actions">
            <Button render={<Link href="/register" />} variant="primary" size="lg">
              Start Practicing
            </Button>
            <Button render={<Link href="#features" />} variant="secondary" size="lg">
              Explore Features
            </Button>
          </div>
        </Reveal>

        <Reveal delay={260}>
          <div className="hero__mock">
            <div className="hero__guides" aria-hidden="true" />
            <span className="hero__corner hero__corner--tl" aria-hidden="true">
              + 01
            </span>
            <span className="hero__corner hero__corner--tr" aria-hidden="true">
              + 02
            </span>
            <HeroPreview />
            <HeroThumbnails />
          </div>
          <p className="mt-5 text-center font-inter text-[11px] tracking-[0.04em] text-slate">
            Topics · Practice sessions · Company sheets · Progress · History
          </p>
        </Reveal>
      </div>
    </section>
  );
}
