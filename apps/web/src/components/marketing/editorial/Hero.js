import Link from "next/link";
import { ArrowRightIcon } from "@/components/ui/icons";
import Reveal from "./Reveal";
import DashboardPreview from "./DashboardPreview";

export default function Hero() {
  return (
    <section className="relative px-4 pb-12 sm:px-6 sm:pb-16 md:px-8">
      <div className="mx-auto max-w-[960px]">
        <div className="text-center ui-enter">
          <Reveal>
              <p className="inline-flex items-center gap-2.5 rounded-tags bg-ash px-4 py-1.5 text-13 uppercase tracking-[0.08em] text-slate mx-auto mb-6">
              <span className="h-1.5 w-1.5 rounded-full bg-slate" />
              Placement Aptitude Practice
            </p>
          </Reveal>

          <Reveal delay={80}>
            <h1 className="mx-auto mt-0 max-w-[46ch] text-center text-[clamp(34px,5.5vw,56px)] leading-[1.06] tracking-[-0.025em] text-ink">
              Prepare smarter.
              <span className="tone-line">Practice with purpose.</span>
            </h1>
          </Reveal>

          {/* Large framed dashboard preview, right below the heading */}
          <Reveal delay={140} className="mt-10 relative mx-auto max-w-[960px]">
            <div
              className="relative page-frame frame-marks rounded-[20px] bg-surface shadow-[0_24px_60px_rgb(17 17 17 / 0.08)] overflow-hidden"
            >
              <div className="fade-out absolute inset-0 pointer-events-none" />
              <DashboardPreview />
            </div>
            <p className="mt-4 text-center text-11 uppercase tracking-[0.12em] text-faint">
              Illustrative preview · sample dashboard data
            </p>
          </Reveal>

          <Reveal delay={220}>
            <p className="mx-auto mt-6 max-w-[46ch] text-center text-15 leading-[1.7] text-muted-foreground">
              Master aptitude topic by topic, practice through realistic
              sessions, and prepare for the companies you want to crack.
            </p>
          </Reveal>

          <Reveal delay={280}>
            <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/register"
                className="btn-cta-primary"
                aria-label="Start practicing"
              >
                Start Practicing <ArrowRightIcon className="h-4 w-4" />
              </Link>
              <Link
                href="#features"
                className="btn-cta-secondary landing-link"
                aria-label="Explore topics"
              >
                Explore Topics
              </Link>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
