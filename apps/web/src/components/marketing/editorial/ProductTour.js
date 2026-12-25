"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Reveal from "./Reveal";
import {
  PencilIcon,
  LayersIcon,
  BuildingIcon,
  ClipboardCheckIcon,
  ChartIcon,
  TrophyIcon,
  ZapIcon,
  ChatIcon,
  ClockIcon,
  CalendarIcon,
  UsersIcon,
  HeartIcon,
  ArrowRightIcon,
} from "@/components/ui/icons";

function Track({ value, className = "" }) {
  return (
    <div className={`h-1 overflow-hidden rounded-full bg-mist ${className}`}>
      <div className="h-full rounded-full bg-graphite" style={{ width: value }} />
    </div>
  );
}

function Stagger({ children, index = 0 }) {
  return (
    <div className="showcase-stagger" style={{ "--d": `${index * 50}ms` }}>
      {children}
    </div>
  );
}

function Chip({ children, active = false }) {
  return (
    <span
      className={`rounded-tags px-2.5 py-1 font-inter text-[12px] ${
        active ? "bg-graphite text-canvas" : "bg-ash text-steel"
      }`}
    >
      {children}
    </span>
  );
}

/* ── Practice ─────────────────────────────────────────────────────── */

function PracticePreview() {
  const options = ["24 days", "30 days", "28 days", "32 days"];
  const correctIndex = 1;
  const [selected, setSelected] = useState(correctIndex);
  return (
    <div className="mx-auto grid h-full w-full max-w-[940px] content-center gap-4 p-5 sm:p-7 lg:p-8 lg:grid-cols-[1fr_240px]">
      <div>
        <Stagger index={0}>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-inter text-[13px] text-slate">Time &amp; Work</span>
            <span className="font-inter text-[13px] text-faint">·</span>
            <span className="font-inter text-[13px] text-slate">Question 7 of 20</span>
            <span className="ml-auto rounded-md border border-mist px-2 py-0.5 font-inter text-[12px] text-steel">
              Medium
            </span>
          </div>
        </Stagger>
        <Stagger index={1}>
          <p className="mt-3 max-w-[52ch] font-inter text-[15px] leading-[1.65] text-graphite">
            A and B together can complete a work in 12 days. B alone takes 20
            days to complete the same work. How long will A alone take?
          </p>
        </Stagger>
        <Stagger index={2}>
          <div className="mt-3 grid gap-1.5 sm:grid-cols-2">
            {options.map((option, i) => {
              const isSelected = selected === i;
              const isCorrect = i === correctIndex;
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelected(i)}
                  className={`flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left transition-colors ${
                    isSelected
                      ? isCorrect
                        ? "border-graphite bg-canvas"
                        : "border-danger bg-canvas"
                      : "border-mist bg-canvas hover:border-mist-strong"
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full font-inter text-[11px] ${
                      isSelected
                        ? isCorrect
                          ? "bg-graphite text-canvas"
                          : "bg-danger text-canvas"
                        : "bg-ash text-slate"
                    }`}
                  >
                    {String.fromCharCode(65 + i)}
                  </span>
                  <span className="font-inter text-[14px] text-graphite">{option}</span>
                  {isSelected && (
                    <span
                      className={`ml-auto font-inter text-[11px] ${
                        isCorrect ? "text-success" : "text-danger"
                      }`}
                    >
                      {isCorrect ? "Correct" : "Try again"}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </Stagger>
        <Stagger index={3}>
          <div className="mt-3 rounded-lg border border-mist bg-ash p-2.5">
            <p className="font-inter text-[11px] uppercase tracking-[0.08em] text-slate">
              Explanation
            </p>
            <p className="mt-1 font-inter text-[13px] leading-relaxed text-steel">
              A&apos;s one-day work = 1/12 − 1/20 = 1/30, so A alone takes 30 days.
            </p>
          </div>
        </Stagger>
      </div>

      <Stagger index={1}>
        <div className="space-y-2">
          <div className="rounded-xl bg-ash p-3">
            <div className="flex items-center justify-between">
              <span className="font-inter text-[11px] uppercase tracking-[0.08em] text-slate">
                Time left
              </span>
              <span className="font-inter text-[13px] tabular-nums text-graphite">24:16</span>
            </div>
            <div className="mt-2">
              <Track value="35%" />
            </div>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              <div className="rounded-md bg-canvas p-1.5 text-center">
                <p className="font-inter text-[14px] font-medium text-graphite">7</p>
                <p className="font-inter text-[11px] text-slate">Answered</p>
              </div>
              <div className="rounded-md bg-canvas p-1.5 text-center">
                <p className="font-inter text-[14px] font-medium text-graphite">84%</p>
                <p className="font-inter text-[11px] text-slate">Accuracy</p>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-5 gap-1">
            {Array.from({ length: 10 }).map((_, i) => (
              <span
                key={i}
                className={`flex h-6 items-center justify-center rounded-md font-inter text-[11px] ${
                  i === 6
                    ? "bg-graphite text-canvas"
                    : i < 6
                      ? "bg-ash text-graphite"
                      : "bg-ash text-slate"
                }`}
              >
                {i + 1}
              </span>
            ))}
          </div>
        </div>
      </Stagger>
    </div>
  );
}

/* ── Topics ───────────────────────────────────────────────────────── */

function TopicsPreview() {
  const topics = [
    ["Quantitative Aptitude", "12 subtopics · 320 Qs", "48%", ["Profit & Loss", "Percentage", "Time & Work"]],
    ["Logical Reasoning", "8 subtopics · 210 Qs", "35%", ["Syllogisms", "Puzzles", "Series"]],
    ["Verbal Ability", "6 subtopics · 160 Qs", "62%", ["Synonyms", "RC", "Error Spotting"]],
  ];
  return (
    <div className="mx-auto flex h-full w-full max-w-[940px] flex-col justify-center p-5 sm:p-7 lg:p-8">
      <Stagger index={0}>
        <div className="flex items-center justify-between rounded-xl bg-ash p-3">
          <div>
            <p className="font-inter text-[11px] uppercase tracking-[0.08em] text-slate">
              Overall progress
            </p>
            <p className="mt-1 font-inter text-[22px] font-medium leading-none text-graphite">43%</p>
          </div>
          <p className="font-inter text-[12px] text-slate">486 of 810 questions</p>
        </div>
      </Stagger>
      <div className="mt-3 space-y-2">
        {topics.map(([title, meta, progress, subtopics], i) => (
          <Stagger key={title} index={i + 1}>
            <div className="rounded-xl border border-mist bg-canvas p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="font-inter text-[14px] font-medium text-graphite">{title}</p>
                <span className="font-inter text-[12px] tabular-nums text-slate">{progress}</span>
              </div>
              <p className="mt-0.5 font-inter text-[12px] text-slate">{meta}</p>
              <div className="mt-2">
                <Track value={progress} />
              </div>
              <div className="mt-2 flex flex-wrap gap-1">
                {subtopics.map((s) => (
                  <span
                    key={s}
                    className="rounded-md bg-ash px-1.5 py-0.5 font-inter text-[11px] text-steel"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>
          </Stagger>
        ))}
      </div>
    </div>
  );
}

/* ── Companies ────────────────────────────────────────────────────── */

function CompaniesPreview() {
  const rows = [
    ["TCS", "TCS NQT · 12 sheets · 150 Qs", "Medium", "64%"],
    ["Infosys", "Infosys SP · 10 sheets · 120 Qs", "Medium", "41%"],
    ["Accenture", "Accenture ADF · 8 sheets · 90 Qs", "Hard", "28%"],
    ["Capgemini", "Capgemini Exceller · 6 sheets · 75 Qs", "Easy", "73%"],
  ];
  return (
    <div className="mx-auto grid h-full w-full max-w-[940px] content-center gap-4 p-5 sm:p-7 lg:p-8 lg:grid-cols-[1fr_240px]">
      <div className="divide-y divide-mist overflow-hidden rounded-xl border border-mist bg-canvas">
        {rows.map(([company, meta, difficulty, progress], i) => (
          <Stagger key={company} index={i}>
            <div className="flex items-center gap-3 px-3 py-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ash font-inter text-[13px] font-medium text-graphite">
                {company.charAt(0)}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate font-inter text-[14px] font-medium text-graphite">
                    {company}
                  </p>
                  <span className="shrink-0 rounded-md bg-ash px-1.5 py-0.5 font-inter text-[11px] text-steel">
                    {difficulty}
                  </span>
                </div>
                <p className="mt-0.5 truncate font-inter text-[12px] text-slate">{meta}</p>
                <div className="mt-1.5 max-w-[220px]">
                  <Track value={progress} />
                </div>
              </div>
              <span className="shrink-0 font-inter text-[12px] tabular-nums text-slate">
                {progress}
              </span>
            </div>
          </Stagger>
        ))}
      </div>
      <Stagger index={2}>
        <div className="h-full rounded-xl bg-ash p-4">
          <p className="font-inter text-[11px] uppercase tracking-[0.08em] text-slate">Up next</p>
          <p className="mt-1.5 font-inter text-[15px] font-medium text-graphite">
            TCS NQT · Set 08
          </p>
          <p className="mt-0.5 font-inter text-[12px] leading-relaxed text-slate">
            25 questions · 60 min · Test mode
          </p>
          <div className="mt-3 rounded-buttons bg-graphite py-1.5 text-center font-inter text-[12px] text-canvas">
            Continue sheet
          </div>
          <div className="mt-3">
            <Track value="42%" />
          </div>
          <p className="mt-1.5 font-inter text-[12px] text-slate">5 of 12 sheets complete</p>
        </div>
      </Stagger>
    </div>
  );
}

/* ── Tests ────────────────────────────────────────────────────────── */

function TestsPreview() {
  const [current, setCurrent] = useState(11);
  return (
    <div className="mx-auto grid h-full w-full max-w-[940px] content-center gap-4 p-5 sm:p-7 lg:p-8 lg:grid-cols-[1fr_240px]">
      <div>
        <Stagger index={0}>
          <div className="rounded-xl border border-mist bg-canvas p-4">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-inter text-[15px] font-medium text-graphite">Aptitude Mock · 04</p>
              <span className="rounded-md bg-ash px-1.5 py-0.5 font-inter text-[11px] text-steel">
                Hard
              </span>
              <span className="ml-auto font-inter text-[12px] tabular-nums text-slate">
                30 Qs · 60 min
              </span>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1.5 rounded-md bg-ash px-2 py-1 font-inter text-[12px] text-graphite">
                <ClockIcon className="h-3 w-3" />
                42:18
              </span>
              <span className="font-inter text-[12px] text-slate">
                Question {current + 1} of 30
              </span>
              <span className="ml-auto rounded-buttons bg-graphite px-3 py-1.5 font-inter text-[12px] text-canvas">
                Submit test
              </span>
            </div>
            <div className="mt-3 grid grid-cols-10 gap-1">
              {Array.from({ length: 30 }).map((_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`Question ${i + 1}`}
                  aria-pressed={i === current}
                  onClick={() => setCurrent(i)}
                  className={`flex h-5 items-center justify-center rounded font-inter text-[10px] transition-colors ${
                    i === current
                      ? "bg-graphite text-canvas"
                      : i < 11
                        ? "bg-ash text-graphite hover:opacity-80"
                        : "bg-ash text-slate hover:opacity-80"
                  }`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          </div>
        </Stagger>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {[
            ["Aptitude Mock · 03", "Completed · 81%"],
            ["Company Sprint · TCS", "Completed · 76%"],
          ].map(([title, meta], i) => (
            <Stagger key={title} index={i + 1}>
              <div className="flex items-center justify-between rounded-xl bg-ash px-3 py-2.5">
                <div>
                  <p className="font-inter text-[13px] font-medium text-graphite">{title}</p>
                  <p className="mt-0.5 font-inter text-[12px] text-slate">{meta}</p>
                </div>
                <span className="font-inter text-[12px] text-steel">Review →</span>
              </div>
            </Stagger>
          ))}
        </div>
      </div>
      <Stagger index={2}>
        <div className="rounded-xl bg-ash p-4">
          <p className="font-inter text-[11px] uppercase tracking-[0.08em] text-slate">Summary</p>
          <div className="mt-2 space-y-2">
            {[
              ["Answered", "18"],
              ["Marked", "2"],
              ["Remaining", "10"],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between">
                <span className="font-inter text-[12px] text-slate">{label}</span>
                <span className="font-inter text-[14px] font-medium text-graphite">{value}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 border-t border-mist pt-3">
            <div className="flex items-center justify-between">
              <span className="font-inter text-[12px] text-slate">Best score</span>
              <span className="font-inter text-[13px] font-medium text-graphite">84%</span>
            </div>
            <div className="mt-1.5 flex items-center justify-between">
              <span className="font-inter text-[12px] text-slate">Avg. pace</span>
              <span className="font-inter text-[13px] font-medium text-graphite">1.8 min/Q</span>
            </div>
          </div>
        </div>
      </Stagger>
    </div>
  );
}

/* ── Progress ─────────────────────────────────────────────────────── */

function ProgressPreview() {
  return (
    <div className="mx-auto flex h-full w-full max-w-[940px] flex-col justify-center p-5 sm:p-7 lg:p-8">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          ["Accuracy", "78%", "+4% this month"],
          ["Solved", "486", "32 this week"],
          ["Topics done", "9/36", "3 in progress"],
          ["Streak", "6 days", "Best 14"],
        ].map(([label, value, sub], i) => (
          <Stagger key={label} index={i}>
            <div className="rounded-xl bg-ash p-3">
              <p className="font-inter text-[11px] uppercase tracking-[0.08em] text-slate">
                {label}
              </p>
              <p className="mt-1 font-inter text-[19px] font-medium leading-none text-graphite">
                {value}
              </p>
              <p className="mt-1 font-inter text-[12px] text-slate">{sub}</p>
            </div>
          </Stagger>
        ))}
      </div>
      <Stagger index={3}>
        <div className="mt-3 rounded-xl border border-mist bg-canvas p-3">
          <div className="flex items-baseline justify-between">
            <p className="font-inter text-[13px] font-medium text-graphite">Performance trend</p>
            <p className="font-inter text-[12px] text-slate">Last 12 weeks</p>
          </div>
          <div className="mt-3 flex h-[72px] items-end gap-1">
            {[34, 48, 40, 58, 52, 66, 60, 72, 68, 78, 74, 86].map((height, i) => (
              <div
                key={i}
                className={`flex-1 rounded-[3px] ${i === 11 ? "bg-graphite" : "bg-mist-strong"}`}
                style={{ height: `${height}%` }}
              />
            ))}
          </div>
        </div>
      </Stagger>
      <Stagger index={4}>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          {[
            ["Quantitative", "78%"],
            ["Logical", "64%"],
            ["Verbal", "58%"],
          ].map(([topic, progress]) => (
            <div key={topic} className="rounded-lg border border-mist bg-canvas p-2.5">
              <div className="flex items-center justify-between">
                <span className="font-inter text-[12px] text-graphite">{topic}</span>
                <span className="font-inter text-[11px] tabular-nums text-slate">{progress}</span>
              </div>
              <div className="mt-1.5">
                <Track value={progress} />
              </div>
            </div>
          ))}
        </div>
      </Stagger>
    </div>
  );
}

/* ── Leaderboard ──────────────────────────────────────────────────── */

function LeaderboardPreview() {
  const rows = [
    ["1", "AK", "Arjun Kumar", "1,842"],
    ["2", "RS", "Riya Sharma", "1,756"],
    ["3", "PM", "Priya Mehta", "1,684"],
    ["4", "NK", "Nikhil Kapoor", "1,590"],
    ["347", "AM", "Anish Maniyar", "610"],
  ];
  return (
    <div className="mx-auto flex h-full w-full max-w-[940px] flex-col justify-center p-5 sm:p-7 lg:p-8">
      <Stagger index={0}>
        <div className="flex flex-wrap gap-1.5">
          {["Overall", "Questions", "Accuracy", "Streak"].map((filter, i) => (
            <Chip key={filter} active={i === 0}>
              {filter}
            </Chip>
          ))}
        </div>
      </Stagger>
      <Stagger index={1}>
        <div className="mt-3 overflow-hidden rounded-xl border border-mist bg-canvas">
          <div className="grid grid-cols-[36px_1fr_auto] gap-2 border-b border-mist bg-ash px-3 py-2 font-inter text-[11px] uppercase tracking-[0.08em] text-slate">
            <span>Rank</span>
            <span>Learner</span>
            <span className="text-right">XP</span>
          </div>
          {rows.map(([rank, initials, name, xp], i) => (
            <div
              key={name}
              className={`grid grid-cols-[36px_1fr_auto] items-center gap-2 px-3 py-2 ${
                i === 4 ? "bg-ash" : ""
              }`}
            >
              <span className="font-inter text-[12px] tabular-nums text-graphite">{rank}</span>
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-ash font-inter text-[10px] text-graphite">
                  {initials}
                </span>
                <span className="truncate font-inter text-[13px] text-graphite">
                  {name}
                  {i === 4 && (
                    <span className="ml-1.5 rounded-tags bg-graphite px-1.5 py-0.5 font-inter text-[10px] text-canvas">
                      You
                    </span>
                  )}
                </span>
              </div>
              <span className="font-inter text-[12px] tabular-nums text-graphite">{xp}</span>
            </div>
          ))}
        </div>
      </Stagger>
      <Stagger index={2}>
        <div className="mt-3 rounded-xl border border-mist bg-ash p-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="font-inter text-[18px] font-medium text-graphite">#347</span>
              <span className="font-inter text-[12px] text-slate">Your current rank</span>
            </div>
            <span className="font-inter text-[13px] font-medium text-graphite">610 XP</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-1">
            {["First Step", "Week Warrior", "Century Club"].map((badge) => (
              <span
                key={badge}
                className="rounded-md bg-canvas px-1.5 py-0.5 font-inter text-[11px] text-brass"
              >
                {badge}
              </span>
            ))}
          </div>
        </div>
      </Stagger>
    </div>
  );
}

/* ── Contests ─────────────────────────────────────────────────────── */

function ContestsPreview() {
  return (
    <div className="mx-auto grid h-full w-full max-w-[940px] content-center gap-3 p-5 sm:p-7 lg:p-8 lg:grid-cols-2 lg:gap-5">
      <Stagger index={0}>
        <div className="h-full rounded-xl border border-mist bg-canvas p-4">
          <span className="rounded-tags bg-ash px-2 py-0.5 font-inter text-[11px] text-brass">
            Weekly
          </span>
          <p className="mt-2 font-inter text-[15px] font-medium text-graphite">
            Weekly Aptitude Contest
          </p>
          <p className="mt-0.5 font-inter text-[12px] text-slate">
            Mixed aptitude · 30 questions · 60 min
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3 font-inter text-[12px] text-steel">
            <span className="flex items-center gap-1">
              <CalendarIcon className="h-3 w-3" />
              Aug 31
            </span>
            <span className="flex items-center gap-1">
              <ClockIcon className="h-3 w-3" />
              10:00 AM
            </span>
            <span className="flex items-center gap-1">
              <UsersIcon className="h-3 w-3" />
              12.4K
            </span>
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-mist pt-3">
            <span className="font-inter text-[12px] text-brass">Starts in 3d 4h</span>
            <span className="rounded-buttons bg-graphite px-3 py-1.5 font-inter text-[12px] text-canvas">
              Register now
            </span>
          </div>
        </div>
      </Stagger>
      <Stagger index={1}>
        <div className="h-full rounded-xl border border-mist bg-canvas p-4">
          <p className="font-inter text-[11px] uppercase tracking-[0.08em] text-slate">
            Last result
          </p>
          <p className="mt-1.5 font-inter text-[15px] font-medium text-graphite">
            Weekly Contest #45
          </p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {[
              ["Score", "24/30"],
              ["Rank", "#142"],
              ["Percentile", "88.5"],
            ].map(([label, value]) => (
              <div key={label} className="rounded-lg bg-ash p-2 text-center">
                <p className="font-inter text-[14px] font-medium text-graphite">{value}</p>
                <p className="mt-0.5 font-inter text-[11px] text-slate">{label}</p>
              </div>
            ))}
          </div>
          <div className="mt-3">
            <Track value="80%" />
          </div>
          <p className="mt-1.5 font-inter text-[12px] text-slate">
            Ahead of 88.5% of participants
          </p>
        </div>
      </Stagger>
    </div>
  );
}

/* ── Discussions ──────────────────────────────────────────────────── */

function DiscussionsPreview() {
  const replies = [
    ["RS", "Riya", "Use the complement rule first — it usually cuts the working in half."],
    ["NK", "Nikhil", "Try the multiplication principle on smaller cases before the full set."],
    ["PM", "Priya", "I practise 10 timed probability questions every week. That helped most."],
  ];
  return (
    <div className="mx-auto flex h-full w-full max-w-[940px] flex-col justify-center p-5 sm:p-7 lg:p-8">
      <Stagger index={0}>
        <div className="rounded-xl border border-mist bg-canvas p-3.5">
          <div className="flex items-start gap-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ash font-inter text-[11px] text-graphite">
              AM
            </span>
            <div className="min-w-0">
              <p className="font-inter text-[14px] font-medium text-graphite">
                How to solve Probability faster?
              </p>
              <p className="mt-1 font-inter text-[13px] leading-relaxed text-steel">
                I keep spending 3+ minutes on probability questions in tests. Any
                shortcuts or approaches that work?
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-3 font-inter text-[11px] text-slate">
                <span className="rounded-tags bg-ash px-1.5 py-0.5 text-brass">Probability</span>
                <span className="flex items-center gap-1">
                  <ChatIcon className="h-3 w-3" />
                  12 replies
                </span>
                <span className="flex items-center gap-1">
                  <HeartIcon className="h-3 w-3" />
                  34 likes
                </span>
              </div>
            </div>
          </div>
        </div>
      </Stagger>
      <div className="mt-2 ml-4 space-y-2 border-l border-mist pl-3">
        {replies.map(([initials, name, text], i) => (
          <Stagger key={name} index={i + 1}>
            <div className="rounded-lg bg-ash px-2.5 py-2">
              <div className="flex items-center gap-1.5">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-canvas font-inter text-[10px] text-graphite">
                  {initials}
                </span>
                <span className="font-inter text-[12px] font-medium text-graphite">{name}</span>
                <span className="font-inter text-[11px] text-slate">· reply</span>
              </div>
              <p className="mt-1 font-inter text-[12px] leading-relaxed text-steel">{text}</p>
            </div>
          </Stagger>
        ))}
      </div>
    </div>
  );
}

/* ── History ──────────────────────────────────────────────────────── */

function HistoryPreview() {
  const rows = [
    ["Quantitative Aptitude", "25 questions · Yesterday", "84%"],
    ["Logical Reasoning", "20 questions · 2 days ago", "76%"],
    ["TCS NQT · Company Test", "30 questions · 4 days ago", "81%"],
    ["Verbal Ability", "15 questions · Last week", "88%"],
    ["Aptitude Mock · 03", "30 questions · Last week", "79%"],
  ];
  return (
    <div className="mx-auto flex h-full w-full max-w-[940px] flex-col justify-center p-5 sm:p-7 lg:p-8">
      <Stagger index={0}>
        <div className="flex flex-wrap gap-1.5">
          {["All", "Practice", "Tests", "Company"].map((filter, i) => (
            <Chip key={filter} active={i === 0}>
              {filter}
            </Chip>
          ))}
        </div>
      </Stagger>
      <Stagger index={1}>
        <div className="mt-3 divide-y divide-mist overflow-hidden rounded-xl border border-mist bg-canvas">
          {rows.map(([title, meta, accuracy]) => (
            <div key={title} className="flex items-center gap-3 px-3 py-2.5">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-graphite" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-inter text-[13px] font-medium text-graphite">{title}</p>
                <p className="mt-0.5 font-inter text-[12px] text-slate">{meta}</p>
              </div>
              <span className="shrink-0 font-inter text-[13px] tabular-nums text-graphite">
                {accuracy}
              </span>
              <span className="hidden shrink-0 items-center gap-0.5 font-inter text-[12px] text-steel sm:flex">
                Review
                <ArrowRightIcon className="h-3 w-3" />
              </span>
            </div>
          ))}
        </div>
      </Stagger>
    </div>
  );
}

const TABS = [
  {
    id: "Practice",
    label: "Practice",
    icon: PencilIcon,
    url: "ascend.app/practice",
    title: "Practice at your own pace.",
    description:
      "Choose a topic, solve questions, get feedback, and strengthen your understanding through focused practice.",
    points: [
      "Question text with difficulty",
      "Multiple-choice answer feedback",
      "Timer and question navigation",
    ],
    Preview: PracticePreview,
  },
  {
    id: "Topics",
    label: "Topics",
    icon: LayersIcon,
    url: "ascend.app/topics",
    title: "A structured path to better preparation.",
    description:
      "Explore quantitative aptitude, logical reasoning, and verbal ability through organized topics and subtopics.",
    points: [
      "Quant, Logical and Verbal tracks",
      "Subtopic-level progress",
      "Question counts per topic",
    ],
    Preview: TopicsPreview,
  },
  {
    id: "Companies",
    label: "Companies",
    icon: BuildingIcon,
    url: "ascend.app/companies",
    title: "Prepare for the companies you want.",
    description:
      "Explore company-specific preparation material and practice questions organized around placement requirements.",
    points: [
      "Company preparation sheets",
      "Pattern-based question sets",
      "Sheet progress and next steps",
    ],
    Preview: CompaniesPreview,
  },
  {
    id: "Tests",
    label: "Tests",
    icon: ClipboardCheckIcon,
    url: "ascend.app/tests",
    title: "Experience real assessment conditions.",
    description:
      "Attempt timed assessments, navigate questions, submit your answers, and evaluate your performance.",
    points: [
      "Timed test conditions",
      "Question navigator",
      "Submit and review flow",
    ],
    Preview: TestsPreview,
  },
  {
    id: "Progress",
    label: "Progress",
    icon: ChartIcon,
    url: "ascend.app/progress",
    title: "Understand how far you've come.",
    description:
      "Review your performance, monitor accuracy, identify weaker topics, and understand your learning consistency.",
    points: [
      "Accuracy and solved counts",
      "Topic-wise performance",
      "Activity and consistency",
    ],
    Preview: ProgressPreview,
  },
  {
    id: "Leaderboard",
    label: "Leaderboard",
    icon: TrophyIcon,
    url: "ascend.app/leaderboard",
    title: "Your effort deserves recognition.",
    description:
      "Track your ranking, earn XP, unlock achievements, and compare your performance with other learners.",
    points: [
      "Rankings and XP",
      "Your current position",
      "Achievement badges",
    ],
    Preview: LeaderboardPreview,
  },
  {
    id: "Contests",
    label: "Contests",
    icon: ZapIcon,
    url: "ascend.app/contests",
    title: "Challenge yourself beyond practice.",
    description:
      "Participate in aptitude contests, compete with other students, and evaluate your performance in competitive assessments.",
    points: [
      "Upcoming contests",
      "Participation and timing",
      "Past results and percentile",
    ],
    Preview: ContestsPreview,
  },
  {
    id: "Discussions",
    label: "Discussions",
    icon: ChatIcon,
    url: "ascend.app/discussions",
    title: "Learn better, together.",
    description:
      "Discuss challenging questions, share insights, ask doubts, and learn from the experiences of other students.",
    points: [
      "Posts and replies",
      "Topic tags",
      "Community insights",
    ],
    Preview: DiscussionsPreview,
  },
  {
    id: "History",
    label: "History",
    icon: ClockIcon,
    url: "ascend.app/history",
    title: "Every attempt is a step forward.",
    description:
      "Revisit previous practice sessions and assessments, review results, and understand your preparation journey.",
    points: [
      "Past sessions and tests",
      "Scores and accuracy",
      "Review previous attempts",
    ],
    Preview: HistoryPreview,
  },
];

export default function ProductTour() {
  const [active, setActive] = useState(TABS[0].id);
  const [shown, setShown] = useState(TABS[0].id);
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  const reduceMotion = useRef(false);

  useEffect(() => {
    try {
      reduceMotion.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch {
      reduceMotion.current = false;
    }
    return () => timers.current.forEach(clearTimeout);
  }, []);

  const select = useCallback(
    (id) => {
      if (id === active || phase === "exiting") return;
      if (reduceMotion.current) {
        setActive(id);
        setShown(id);
        return;
      }
      setActive(id);
      setPhase("exiting");
      timers.current.forEach(clearTimeout);
      timers.current = [
        setTimeout(() => {
          setShown(id);
          setPhase("entering");
        }, 190),
        setTimeout(() => setPhase("idle"), 190 + 460),
      ];
    },
    [active, phase],
  );

  const onKeyDown = (event) => {
    const index = TABS.findIndex((tab) => tab.id === active);
    let nextId = null;
    if (event.key === "ArrowRight") nextId = TABS[(index + 1) % TABS.length].id;
    if (event.key === "ArrowLeft") {
      nextId = TABS[(index - 1 + TABS.length) % TABS.length].id;
    }
    if (event.key === "Home") nextId = TABS[0].id;
    if (event.key === "End") nextId = TABS[TABS.length - 1].id;
    if (!nextId) return;
    event.preventDefault();
    select(nextId);
    requestAnimationFrame(() => {
      document.getElementById(`tour-tab-${nextId}`)?.focus();
    });
  };

  const tab = TABS.find((item) => item.id === shown) ?? TABS[0];
  const Panel = tab.Preview;

  return (
    <section id="tour" className="bg-canvas px-4 pt-24 sm:px-6 md:pt-32">
      <div className="mx-auto max-w-[1160px]">
        <Reveal>
          <h2
            className="editorial-heading mx-auto max-w-[680px] text-center text-ink"
            style={{ fontSize: "clamp(30px, 4vw, 38px)", lineHeight: "42px" }}
          >
            Take a closer look.
            <span className="tone-line">at Ascend.</span>
          </h2>
        </Reveal>
        <Reveal delay={100}>
          <p className="mx-auto mt-4 max-w-[600px] text-center font-sans text-[15px] leading-[24px] text-muted-foreground">
            Explore the tools that help you practice, assess your skills,
            prepare for placements, and track your improvement.
          </p>
        </Reveal>

        <Reveal delay={160}>
          <div
            role="tablist"
            aria-label="Product tour"
            onKeyDown={onKeyDown}
            className="mt-8 flex gap-1 overflow-x-auto rounded-lg border border-mist bg-surface p-1 md:mx-auto md:w-fit md:flex-wrap md:justify-center md:overflow-visible"
          >
            {TABS.map((item) => {
              const Icon = item.icon;
              const selected = active === item.id;
              return (
                <button
                  key={item.id}
                  role="tab"
                  type="button"
                  id={`tour-tab-${item.id}`}
                  aria-selected={selected}
                  aria-controls="tour-panel"
                  tabIndex={selected ? 0 : -1}
                  onClick={() => select(item.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 font-sans text-[12px] font-medium transition-colors duration-200 ${
                    selected
                      ? "bg-ink text-white shadow-sm"
                      : "text-muted-foreground hover:text-ink hover:bg-surface-soft"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>
        </Reveal>

        <Reveal delay={200} className="mt-6 text-left">
          <div
            className="overflow-hidden rounded-[20px] border border-mist bg-surface shadow-[0_24px_60px_rgb(17 17 17 / 0.08)]"
          >
            <div className="flex items-center gap-1.5 border-b border-mist bg-surface-soft px-4 py-2.5">
              <span className="h-2 w-2 rounded-full bg-faint" />
              <span className="h-2 w-2 rounded-full bg-faint" />
              <span className="h-2 w-2 rounded-full bg-faint" />
              <span className="ml-3 hidden rounded-md bg-ash px-2.5 py-1 font-sans text-[11px] text-slate sm:block">
                {tab.url}
              </span>
              <span className="ml-auto rounded-md bg-ash px-2 py-0.5 font-sans text-[11px] text-slate">
                Illustrative preview
              </span>
            </div>

            <div
              key={shown}
              role="tabpanel"
              id="tour-panel"
              aria-labelledby={`tour-tab-${shown}`}
              className={
                phase === "exiting"
                  ? "showcase-exit"
                  : phase === "entering"
                    ? "showcase-enter"
                    : undefined
              }
            >
              <div className="border-b border-mist bg-surface p-5 sm:p-6 lg:flex lg:items-end lg:justify-between lg:gap-10 lg:p-8">
                <div className="max-w-[620px]">
                  <p className="font-sans text-[11px] uppercase tracking-[0.08em] text-slate">
                    {tab.label}
                  </p>
                  <h3 className="mt-2 font-sans text-[21px] font-semibold leading-[1.25] tracking-[-0.02em] text-ink sm:text-[25px]">
                    {tab.title}
                  </h3>
                  <p className="mt-2.5 max-w-[560px] font-sans text-[14px] leading-[1.65] text-muted-foreground">
                    {tab.description}
                  </p>
                </div>
                <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 border-t border-mist pt-4 lg:mt-0 lg:max-w-[340px] lg:shrink-0 lg:flex-col lg:gap-y-2 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
                  {tab.points.map((point) => (
                    <li
                      key={point}
                      className="flex items-start gap-2 font-sans text-[12px] leading-[1.5] text-muted-foreground"
                    >
                      <span className="mt-[6px] h-1 w-1 shrink-0 rounded-full bg-ink" />
                      {point}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex min-h-[500px] sm:min-h-[560px] lg:min-h-[620px]">
                <div className="flex min-w-0 flex-1">
                  <Panel />
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
