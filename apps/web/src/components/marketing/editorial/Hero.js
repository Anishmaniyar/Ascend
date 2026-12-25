import Link from "next/link";
import Reveal from "./Reveal";
import DashboardPreview from "./DashboardPreview";

export default function Hero() {
  return (
    <section className="relative px-4 pb-16 pt-16 sm:px-6 sm:pb-20 sm:pt-20 md:px-8 md:pt-24">
      <div className="mx-auto max-w-[1060px]">
        <div className="text-center ui-enter">
          <Reveal>
            <h1 className="landing-title mx-auto mt-0 max-w-[24ch] text-center">
              Prepare smarter.
              <span className="tone-line">Practice with purpose.</span>
            </h1>
          </Reveal>

          <Reveal delay={80}>
            <p className="landing-sub mx-auto mt-5 max-w-[52ch] text-center">
              Master aptitude topic by topic, practice through realistic
              sessions, and prepare for the companies you want to crack.
            </p>
          </Reveal>

          <Reveal delay={120}>
            <Link href="/register" className="landing-cta mt-7">
              Start Practicing
            </Link>
          </Reveal>

          <Reveal delay={180} className="relative mx-auto mt-12 max-w-[1000px] sm:mt-14">
            <div
              className="hero-halo pointer-events-none absolute -inset-x-6 -inset-y-8 rounded-[40px] blur-2xl sm:-inset-x-10"
              aria-hidden="true"
            />
            <div className="relative overflow-hidden rounded-[20px] border border-mist bg-surface shadow-[0_36px_90px_-42px_rgba(17,17,17,0.32)]">
              <DashboardPreview />
            </div>
            <p className="mt-4 text-center text-[10px] uppercase tracking-[0.14em] text-faint">
              Illustrative preview · sample dashboard data
            </p>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
