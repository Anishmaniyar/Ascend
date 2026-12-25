"use client";

import Link from "next/link";
import Reveal from "./Reveal";

/* ═══════════════════════════════════════════════════════════════════
   Feature preview mini-UIs — built from real app patterns, sample data,
   illustrative only. Rendered on the sage mesh background.
   ═══════════════════════════════════════════════════════════════════ */

function PracticePreview() {
  return (
    <div className="flex flex-col gap-3 h-full">
      <div className="flex items-center justify-between">
        <span className="text-[10px] uppercase tracking-[0.1em] text-faint">
          Time &amp; Work
        </span>
        <span className="rounded-md border border-mist px-2 py-0.5 text-[10px] text-slate">
          Medium
        </span>
      </div>
      <p className="mt-1 text-[12px] leading-[1.6] text-ink">
        A and B together can complete a work in 12 days. B alone takes 20
        days. How long will A alone take?
      </p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {["24 days", "30 days", "28 days", "32 days"].map((o, i) => (
          <div
            key={o}
            className={`flex items-center gap-2 rounded-lg border px-3 py-2 ${
              i === 1 ? "border-ink bg-surface" : "border-mist bg-surface"
            }`}
          >
            <span className={`flex h-5 w-5 items-center justify-center rounded-full font-sans text-[10px] ${
              i === 1 ? "bg-ink text-white" : "bg-ash text-slate"
            }`}>
              {String.fromCharCode(65 + i)}
            </span>
            <span className="text-[12px] text-ink">{o}</span>
            {i === 1 && (
              <span className="ml-auto text-[10px] text-slate">Selected</span>
            )}
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-2 border-t border-mist pt-3">
        <div className="h-1 flex-1 rounded-full bg-mist">
          <div className="h-full w-[60%] rounded-full bg-ink" />
        </div>
        <span className="text-[10px] text-faint">7 / 20</span>
        <span className="ml-auto rounded-buttons bg-ink px-3 py-1 text-[11px] text-white">
          Next
        </span>
      </div>
    </div>
  );
}

function CompaniesPreview() {
  const rows = [
    ["TCS", "TCS NQT · 12 sheets", "Medium", "64%"],
    ["Infosys", "Infosys SP · 10 sheets", "Medium", "41%"],
    ["Accenture", "Accenture ADF · 8 sheets", "Hard", "28%"],
  ];
  return (
    <div className="space-y-2 h-full">
      {rows.map(([company, meta, difficulty, progress]) => (
        <div
          key={company}
          className="flex items-center gap-3 rounded-lg border border-mist bg-surface px-3 py-2.5"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-ash font-sans text-[11px] font-medium text-ink">
            {company.charAt(0)}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <p className="truncate text-[12px] font-semibold text-ink">
                {company}
              </p>
              <span className="rounded-md bg-ash px-1.5 py-0.5 text-[9px] text-slate">
                {difficulty}
              </span>
            </div>
            <p className="mt-0.5 truncate text-[10px] text-faint">{meta}</p>
          </div>
          <div className="mt-1 max-w-[140px]">
            <div className="h-1 rounded-full bg-mist">
              <div
                className="h-full rounded-full bg-ink"
                style={{ width: progress }}
              />
            </div>
          </div>
          <span className="shrink-0 text-[10px] tabular-nums text-faint">
            {progress}
          </span>
        </div>
      ))}
    </div>
  );
}

function ProgressPreview() {
  return (
    <div className="grid grid-cols-2 gap-3 h-full">
      <div className="col-span-2 sm:col-span-1 rounded-xl border border-mist bg-surface p-4">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[10px] uppercase tracking-[0.1em] text-faint">
            Accuracy
          </span>
          <span className="text-[20px] font-semibold text-ink">78%</span>
        </div>
        <div className="mt-3 h-1.5 rounded-full bg-mist overflow-hidden">
          <div className="h-full w-[78%] rounded-full bg-ink" />
        </div>
        <p className="mt-2 text-[10px] text-faint">+4% this month</p>
      </div>
      <div className="rounded-xl border border-mist bg-surface p-4">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[10px] uppercase tracking-[0.1em] text-faint">
            Solved
          </span>
          <span className="text-[20px] font-semibold text-ink">486</span>
        </div>
        <div className="mt-3 h-1.5 rounded-full bg-mist overflow-hidden">
          <div className="h-full w-[62%] rounded-full bg-ink" />
        </div>
        <p className="mt-2 text-[10px] text-faint">32 this week</p>
      </div>
      <div className="col-span-2 sm:col-span-1 rounded-xl border border-mist bg-surface p-4">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[10px] uppercase tracking-[0.1em] text-faint">
            Streak
          </span>
          <span className="text-[20px] font-semibold text-ink">6 days</span>
        </div>
        <div className="mt-3 flex gap-1">
          {Array.from({ length: 7 }).map((_, i) => (
            <span
              key={i}
              className={`h-3 w-2 rounded-[3px] ${
                i < 5 ? "bg-ink" : "bg-mist"
              }`}
            />
          ))}
        </div>
        <p className="mt-2 text-[10px] text-faint">Best 14 days</p>
      </div>
    </div>
  );
}

const FEATURES = [
  {
    title: "Practice and timed tests",
    text:
      "Work through questions one at a time with difficulty tags, a timer, and instant feedback, or sit a full timed assessment under real conditions.",
    Preview: PracticePreview,
  },
  {
    title: "Company-specific preparation",
    text:
      "Structured sheets modelled on TCS, Infosys, Accenture and other placement patterns, with sheet progress and what comes next.",
    Preview: CompaniesPreview,
  },
  {
    title: "Progress tracking",
    text:
      "Accuracy, solved counts and streaks across every subtopic, so you always know what to focus on next.",
    Preview: ProgressPreview,
  },
];

function CompactTile({ label, content, href }) {
  return (
    <Link
      href={href}
      className="flex flex-col items-center gap-2 rounded-xl border border-mist bg-surface p-4 text-center transition-colors hover:border-ink hover:shadow-sm"
    >
      <p className="text-[12px] font-semibold text-ink">{label}</p>
      <p className="text-[11px] text-faint">{content}</p>
    </Link>
  );
}

export default function Features() {
  return (
    <section id="features" className="bg-surface px-4 sm:px-6 md:px-8 pb-20 sm:pb-24">
      <div className="mx-auto max-w-[960px]">
        <Reveal>
          <h2 className="mx-auto mt-0 max-w-[46ch] text-center text-[clamp(30px,5vw,40px)] leading-[1.1] tracking-[-0.02em] text-ink">
            Everything you need
            <span className="tone-line">to prepare smarter.</span>
          </h2>
        </Reveal>
        <Reveal delay={90}>
          <p className="mx-auto mt-6 max-w-[46ch] text-center text-15 leading-[1.7] text-muted-foreground">
            From focused aptitude practice to company-specific preparation,
            track your progress and build the confidence to perform better.
          </p>
        </Reveal>

        {/* Three large stacked blocks */}
        <div className="mt-16 space-y-16 sm:space-y-20">
          {FEATURES.map((feature, i) => (
            <Reveal
              key={feature.title}
              delay={160 + i * 80}
              className="grid items-center gap-8 sm:grid-cols-[1fr_460px] sm:gap-12"
            >
              <div className="text-center sm:text-left">
                <h3 className="text-[22px] sm:text-[32px] font-semibold tracking-[-0.02em] text-ink leading-tight">
                  {feature.title}
                </h3>
                <p className="mt-4 text-15 leading-[1.75] text-muted-foreground">
                  {feature.text}
                </p>
              </div>
              <div className="mesh-sage rounded-2xl border border-mist p-6 sm:p-8 shadow-sm relative overflow-hidden min-h-[320px] sm:min-h-[360px] flex flex-col justify-center">
                <div className="absolute inset-0 image-outline pointer-events-none" />
                <feature.Preview />
              </div>
            </Reveal>
          ))}
        </div>

        {/* Compact row: leaderboards, contests, discussions */}
        <Reveal delay={400} className="mt-10 flex flex-wrap justify-center gap-4">
          <CompactTile
            label="Leaderboards"
            content="Your rank, XP and badges"
            href="#tour"
          />
          <CompactTile
            label="Contests"
            content="Weekly aptitude contests"
            href="#tour"
          />
          <CompactTile
            label="Discussions"
            content="Ask doubts, share insights"
            href="#tour"
          />
        </Reveal>
        <p className="mt-8 text-center text-[11px] uppercase tracking-[0.12em] text-faint">
          Illustrative previews · sample dashboard data
        </p>
      </div>
    </section>
  );
}
