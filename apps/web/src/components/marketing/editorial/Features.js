"use client";

import { useState } from "react";
import Reveal from "./Reveal";

function Bar({ w, wh, delay = 0 }) {
  return (
    <div className="feature-bar">
      <span
        className="feature-bar__fill"
        style={{ "--w": w, "--wh": wh, "--d": `${delay}ms` }}
      />
    </div>
  );
}

function TopicsVisual() {
  const rows = [
    ["Quantitative Aptitude", "320 Qs", "48%", "66%"],
    ["Logical Reasoning", "210 Qs", "35%", "54%"],
    ["Verbal Ability", "160 Qs", "62%", "82%"],
  ];
  return (
    <div className="space-y-2.5">
      {rows.map(([topic, qs, w, wh], i) => (
        <div
          key={topic}
          className="feature-row rounded-lg border border-mist bg-canvas px-3 py-2.5"
        >
          <div className="flex items-center justify-between">
            <span className="font-inter text-[12px] font-medium text-graphite">
              {topic}
            </span>
            <span className="font-inter text-[10px] text-slate">{qs}</span>
          </div>
          <div className="mt-2">
            <Bar w={w} wh={wh} delay={i * 80} />
          </div>
        </div>
      ))}
    </div>
  );
}

function PracticeVisual() {
  const options = ["A", "B", "C"];
  return (
    <div className="rounded-xl border border-mist bg-canvas p-3">
      <div className="flex items-center justify-between">
        <div className="h-1.5 w-3/4 rounded-full bg-mist-strong" />
        <span className="rounded-md bg-ash px-1.5 py-0.5 font-inter text-[9px] tabular-nums text-steel">
          24:16
        </span>
      </div>
      <div className="mt-3 space-y-1.5">
        {options.map((option, i) => (
          <div
            key={option}
            className={`feature-choice flex items-center gap-2 rounded-lg border px-2.5 py-2 ${
              i === 1
                ? "feature-choice--active border-graphite"
                : "border-mist"
            }`}
          >
            <span
              className={`flex h-5 w-5 items-center justify-center rounded-full font-inter text-[9px] ${
                i === 1 ? "bg-graphite text-canvas" : "bg-ash text-slate"
              }`}
            >
              {option}
            </span>
            <div
              className={`h-1 flex-1 rounded-full ${
                i === 1 ? "bg-mist-strong" : "bg-mist"
              }`}
            />
            {i === 1 && (
              <span className="font-inter text-[9px] text-slate">Selected</span>
            )}
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-2">
        <div className="flex-1">
          <Bar w="35%" wh="48%" />
        </div>
        <div className="flex gap-1">
          {[0, 1, 2, 3, 4].map((i) => (
            <span
              key={i}
              className={`h-1.5 w-1.5 rounded-full ${
                i < 2 ? "bg-graphite" : "bg-mist-strong"
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function CompaniesVisual() {
  const rows = [
    ["T", "TCS NQT", "12 sheets"],
    ["I", "Infosys", "10 sheets"],
    ["A", "Accenture", "8 sheets"],
  ];
  return (
    <div className="space-y-2">
      {rows.map(([initial, name, sheets]) => (
        <div
          key={name}
          className="feature-row flex items-center gap-2.5 rounded-lg border border-mist bg-canvas px-3 py-2.5"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ash font-inter text-[10px] font-medium text-graphite">
            {initial}
          </span>
          <span className="font-inter text-[12px] font-medium text-graphite">
            {name}
          </span>
          <span className="ml-auto font-inter text-[10px] text-slate">
            {sheets}
          </span>
        </div>
      ))}
    </div>
  );
}

function ProgressVisual() {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-1.5">
        {[
          ["78%", "Accuracy"],
          ["486", "Solved"],
          ["6d", "Streak"],
        ].map(([value, label]) => (
          <div
            key={label}
            className="rounded-lg border border-mist bg-canvas px-2 py-1.5 text-center"
          >
            <p className="font-inter text-[12px] font-medium text-graphite">
              {value}
            </p>
            <p className="font-inter text-[8px] text-slate">{label}</p>
          </div>
        ))}
      </div>
      <div className="rounded-xl border border-mist bg-canvas p-3">
        <div className="feature-chart">
          {[34, 48, 40, 58, 52, 66, 72, 86].map((height, i) => (
            <span
              key={i}
              className={i === 7 ? "is-active" : ""}
              style={{
                "--h": `${height}%`,
                "--hh": `${Math.min(100, height + 16)}%`,
                "--d": `${i * 45}ms`,
              }}
            />
          ))}
        </div>
        <p className="mt-2 font-inter text-[10px] text-slate">
          142 questions this week
        </p>
      </div>
    </div>
  );
}

function LeaderboardVisual() {
  const rows = [
    ["1", "AK", "Arjun Kumar", "1,842"],
    ["2", "RS", "Riya Sharma", "1,756"],
    ["3", "PM", "Priya Mehta", "1,684"],
  ];
  return (
    <div className="space-y-2">
      <div className="overflow-hidden rounded-xl border border-mist bg-canvas">
        {rows.map(([rank, initials, name, xp], i) => (
          <div
            key={rank}
            className={`feature-row flex items-center gap-2.5 px-3 py-2 ${
              i > 0 ? "border-t border-mist" : ""
            }`}
          >
            <span className="font-inter text-[10px] tabular-nums text-slate">
              {rank}
            </span>
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-ash font-inter text-[8px] text-graphite">
              {initials}
            </span>
            <span className="font-inter text-[11px] text-graphite">{name}</span>
            <span className="ml-auto font-inter text-[10px] tabular-nums text-graphite">
              {xp}
            </span>
          </div>
        ))}
      </div>
      <div className="feature-row flex items-center gap-2.5 rounded-xl border border-mist bg-canvas px-3 py-2.5">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-ash font-inter text-[8px] text-graphite">
          AM
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between">
            <span className="font-inter text-[11px] font-medium text-graphite">
              You · #347
            </span>
            <span className="font-inter text-[10px] text-slate">610 XP</span>
          </div>
          <div className="mt-1.5">
            <Bar w="28%" wh="46%" />
          </div>
        </div>
      </div>
      <div className="flex gap-1.5">
        {["First Step", "Week Warrior", "Century"].map((badge) => (
          <span
            key={badge}
            className="feature-badge rounded-md bg-ash px-1.5 py-0.5 font-inter text-[9px] text-steel"
          >
            {badge}
          </span>
        ))}
      </div>
    </div>
  );
}

function CommunityVisual() {
  return (
    <div className="space-y-2">
      <div className="feature-row rounded-xl border border-mist bg-canvas p-3">
        <div className="flex items-center gap-2">
          <span className="feature-pulse h-1.5 w-1.5 rounded-full bg-brass" />
          <span className="font-inter text-[11px] font-medium text-graphite">
            Weekly Aptitude Contest
          </span>
          <span className="ml-auto rounded-tags bg-ash px-1.5 py-0.5 font-inter text-[8px] text-brass">
            Weekly
          </span>
        </div>
        <div className="mt-2.5 flex items-center justify-between">
          <span className="font-inter text-[9px] text-slate">
            Starts in 3d 4h · 12.4K joined
          </span>
          <span className="feature-badge rounded-buttons bg-ash px-2.5 py-1 font-inter text-[9px] text-graphite">
            Register
          </span>
        </div>
      </div>
      <div className="feature-row rounded-xl border border-mist bg-canvas p-3">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-ash font-inter text-[8px] text-graphite">
            AM
          </span>
          <span className="font-inter text-[10px] font-medium text-graphite">
            How to solve Probability faster?
          </span>
        </div>
        <div className="mt-2 space-y-1.5">
          {["Riya", "Nikhil"].map((name, i) => (
            <div
              key={name}
              className={`feature-reply flex items-center gap-2 rounded-md bg-ash px-2 py-1.5 ${
                i === 1 ? "feature-reply--delayed" : ""
              }`}
            >
              <span className="font-inter text-[9px] text-graphite">{name}</span>
              <div className="h-1 flex-1 rounded-full bg-mist-strong" />
            </div>
          ))}
        </div>
        <p className="mt-2 font-inter text-[9px] text-slate">
          12 replies · 34 likes
        </p>
      </div>
    </div>
  );
}

const FEATURES = [
  {
    title: "Structured Aptitude Practice",
    description:
      "Build strong fundamentals across Quantitative Aptitude, Logical Reasoning, and Verbal Ability. Explore structured topics and subtopics, practice questions at different difficulty levels, and learn through detailed explanations.",
    Visual: TopicsVisual,
  },
  {
    title: "Practice and Timed Assessments",
    description:
      "Move beyond individual questions with focused practice sessions and timed assessments. Test your understanding, evaluate your answers, and review your performance.",
    Visual: PracticeVisual,
  },
  {
    title: "Company-Specific Preparation",
    description:
      "Prepare for placement assessments with company-focused question collections and structured preparation material. Focus on the companies and assessment patterns relevant to your career goals.",
    Visual: CompaniesVisual,
  },
  {
    title: "Performance and Progress Tracking",
    description:
      "Understand your learning journey through performance insights. Track accuracy, review previous attempts, identify weaker topics, and understand where to focus next.",
    Visual: ProgressVisual,
  },
  {
    title: "Leaderboards and Achievements",
    description:
      "Stay motivated through XP, achievements, badges, and competitive rankings. Celebrate milestones and compare your progress with other learners.",
    Visual: LeaderboardVisual,
  },
  {
    title: "Contests and Community",
    description:
      "Challenge yourself through aptitude contests and learn alongside other students. Participate in competitions, discuss questions, share insights, and learn from the community.",
    Visual: CommunityVisual,
  },
];

function spotlight(event) {
  const rect = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty("--mx", `${event.clientX - rect.left}px`);
  event.currentTarget.style.setProperty("--my", `${event.clientY - rect.top}px`);
}

export default function Features() {
  const [active, setActive] = useState(null);

  return (
    <section id="features" className="bg-canvas px-4 pt-24 sm:px-6 md:pt-32">
      <div className="mx-auto max-w-[1160px]">
        <Reveal>
          <h2
            className="editorial-heading mx-auto max-w-[680px] text-center text-graphite"
            style={{ fontSize: "clamp(30px, 4vw, 38px)", lineHeight: "42px" }}
          >
            Everything you need to prepare smarter.
          </h2>
        </Reveal>
        <Reveal delay={100}>
          <p className="mx-auto mt-4 max-w-[600px] text-center font-inter text-[15px] leading-[24px] text-steel">
            From focused aptitude practice to company-specific preparation,
            track your progress and build the confidence to perform better.
          </p>
        </Reveal>

        <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature, index) => {
            const Visual = feature.Visual;
            const isActive = active === index;
            return (
              <Reveal key={feature.title} delay={(index % 3) * 70} className="h-full">
                <article
                  role="button"
                  tabIndex={0}
                  aria-pressed={isActive}
                  title="Tap to preview"
                  onClick={() => setActive(isActive ? null : index)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setActive(isActive ? null : index);
                    }
                  }}
                  onMouseMove={spotlight}
                  className={`feature-card group relative flex h-full cursor-pointer flex-col overflow-hidden rounded-cards border border-mist bg-ash p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-mist-strong hover:shadow-[0_14px_38px_-20px_rgba(17,17,17,0.3)] ${
                    isActive ? "feature-card--active" : ""
                  }`}
                >
                  <span className="feature-card__spotlight" aria-hidden="true" />

                  <div className="feature-preview relative">
                    <Visual />
                  </div>

                  <div className="relative mt-5 flex items-start justify-between gap-3">
                    <h3 className="font-inter text-[15px] font-medium leading-[1.35] tracking-[-0.01em] text-graphite">
                      {feature.title}
                    </h3>
                    <span className="feature-pulse mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brass" />
                  </div>
                  <p className="relative mt-2 font-inter text-[13px] leading-[1.6] text-steel">
                    {feature.description}
                  </p>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
