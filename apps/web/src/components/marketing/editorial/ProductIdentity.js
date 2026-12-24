"use client";

import { useState } from "react";
import Reveal from "./Reveal";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  BuildingIcon,
  ChatIcon,
  CheckIcon,
  ClockIcon,
  FlameIcon,
  HomeIcon,
  LayersIcon,
  PencilIcon,
} from "@/components/ui/icons";

const NAV = [
  { label: "Dashboard", Icon: HomeIcon },
  { label: "Topics", Icon: LayersIcon },
  { label: "Company Sheets", Icon: BuildingIcon },
  { label: "Practice", Icon: PencilIcon, active: true },
  { label: "Practice History", Icon: ClockIcon },
  { label: "Discussions", Icon: ChatIcon },
];

const OPTION_LABELS = ["A", "B", "C", "D"];

const QUESTIONS = [
  {
    topic: "Time, Speed & Distance",
    difficulty: "Medium",
    prompt:
      "A train running at 72 km/h crosses a pole in 25 seconds. What is the length of the train?",
    options: ["400 m", "500 m", "550 m", "600 m"],
  },
  {
    topic: "Time, Speed & Distance",
    difficulty: "Medium",
    prompt:
      "A boat covers 24 km downstream in 3 hours and returns upstream in 4 hours. What is the speed of the stream?",
    options: ["0.5 km/h", "1 km/h", "1.5 km/h", "2 km/h"],
  },
  {
    topic: "Time, Speed & Distance",
    difficulty: "Medium",
    prompt:
      "Two cars start from the same point in opposite directions at 45 km/h and 55 km/h. How far apart are they after 2 hours?",
    options: ["180 km", "190 km", "200 km", "220 km"],
  },
];

const TOTAL = 20;
const SESSION_START = 12;

function FlagIcon({ className, filled = false }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
      <line x1="4" y1="22" x2="4" y2="15" />
    </svg>
  );
}

function initialAnswers() {
  const next = {};
  for (let i = 1; i <= 11; i += 1) next[i] = i % 4;
  next[SESSION_START] = 1;
  return next;
}

export default function ProductIdentity() {
  const [current, setCurrent] = useState(SESSION_START);
  const [answers, setAnswers] = useState(initialAnswers);
  const [marked, setMarked] = useState(() => new Set([5]));
  const [submitted, setSubmitted] = useState(false);

  const question =
    QUESTIONS[
      (((current - SESSION_START) % QUESTIONS.length) + QUESTIONS.length) %
        QUESTIONS.length
    ];
  const selected = answers[current];
  const isMarked = marked.has(current);
  const answeredCount = Object.values(answers).filter(
    (value) => value !== undefined && value !== null,
  ).length;
  const progress = Math.round((answeredCount / TOTAL) * 100);

  const selectOption = (index) => {
    setSubmitted(false);
    setAnswers((prev) => ({ ...prev, [current]: index }));
  };

  const clearAnswer = () => {
    setSubmitted(false);
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[current];
      return next;
    });
  };

  const toggleMark = () => {
    setMarked((prev) => {
      const next = new Set(prev);
      if (next.has(current)) next.delete(current);
      else next.add(current);
      return next;
    });
  };

  return (
    <section id="product" className="bg-canvas px-4 pt-24 sm:px-6 md:pt-32">
      <div className="mx-auto max-w-[1160px]">
        <Reveal>
          <p className="text-center font-inter text-[11px] uppercase tracking-[0.14em] text-brass">
            Inside Ascend
          </p>
          <h2
            className="editorial-heading mx-auto mt-3 max-w-[680px] text-center text-graphite"
            style={{ fontSize: "clamp(30px, 4vw, 38px)", lineHeight: "42px" }}
          >
            The workspace behind your preparation.
          </h2>
        </Reveal>
        <Reveal delay={100}>
          <p className="mx-auto mt-4 max-w-[600px] text-center font-inter text-[15px] leading-[24px] text-steel">
            A distraction-free practice session with topic context, clear
            navigation, and progress that updates as you go, built for the way
            placement tests actually feel.
          </p>
        </Reveal>

        <Reveal delay={160}>
          <div className="identity-frame mt-12">
            <div className="identity-glow" aria-hidden="true" />
            <span
              className="identity-marker identity-marker--tl hidden sm:block"
              aria-hidden="true"
            >
              + 01
            </span>
            <span
              className="identity-marker identity-marker--tr hidden sm:block"
              aria-hidden="true"
            >
              + 02
            </span>

            <div className="identity-console font-inter">
              <div className="flex items-center gap-1.5 border-b border-white/[0.07] bg-[#121312] px-4 py-3 sm:px-5">
                <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                <span className="ml-3 hidden rounded-full bg-white/[0.06] px-3 py-1 text-[11px] text-[#9a9d97] sm:inline-flex">
                  ascend.app/practice/session
                </span>
                <span className="ml-auto hidden items-center gap-2 sm:flex">
                  <span className="rounded-full bg-white/[0.06] px-2.5 py-1 text-[11px] text-[#b9bcb5]">
                    {question.difficulty}
                  </span>
                  <span className="text-[11px] tabular-nums text-[#8a8d87]">
                    Q {current} / {TOTAL}
                  </span>
                </span>
              </div>

              <div className="grid lg:grid-cols-[208px_minmax(0,1fr)_252px]">
                <aside className="hidden flex-col border-r border-white/[0.07] bg-[#111211] p-4 lg:flex">
                  <div className="flex items-center gap-2 px-2">
                    <span className="flex h-5 w-5 items-center justify-center rounded-[5px] bg-[#f2f2f0] text-[11px] font-semibold leading-none text-[#101110]">
                      A
                    </span>
                    <span className="text-[13px] font-medium tracking-[-0.01em] text-[#f2f2f0]">
                      Ascend
                    </span>
                  </div>
                  <p className="mt-6 px-2 text-[10px] uppercase tracking-[0.16em] text-[#777a74]">
                    Prepare
                  </p>
                  <nav className="mt-2 space-y-0.5">
                    {NAV.map(({ label, Icon, active }) => (
                      <div
                        key={label}
                        className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12px] ${
                          active
                            ? "bg-white/[0.08] font-medium text-[#f2f2f0]"
                            : "text-[#9a9d97]"
                        }`}
                      >
                        {active ? (
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#f2f2f0]" />
                        ) : (
                          <Icon className="h-3.5 w-3.5 shrink-0" />
                        )}
                        {label}
                      </div>
                    ))}
                  </nav>
                  <div className="mt-6 rounded-2xl border border-white/[0.06] bg-[#171917] p-3.5 lg:mt-auto">
                    <p className="text-[11px] font-medium text-[#f2f2f0]">
                      Session 14
                    </p>
                    <p className="mt-1 text-[10px] text-[#8a8d87]">
                      {answeredCount} of {TOTAL} · 78% acc.
                    </p>
                    <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/[0.08]">
                      <div
                        className="h-full rounded-full bg-[#f2f2f0] transition-all duration-300"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                </aside>

                <div className="min-w-0 p-5 sm:p-7 lg:p-9">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    <p className="text-[11px] text-[#8a8d87]">
                      {question.topic}
                      <span className="mx-1.5 text-[#565a55]">·</span>
                      Question {current}
                    </p>
                    <div className="ml-auto flex items-center gap-2">
                      <button
                        type="button"
                        onClick={toggleMark}
                        aria-pressed={isMarked}
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] transition-colors ${
                          isMarked
                            ? "bg-white/[0.1] text-[#f2f2f0]"
                            : "text-[#9a9d97] hover:bg-white/[0.06] hover:text-[#f2f2f0]"
                        }`}
                      >
                        <FlagIcon className="h-3.5 w-3.5" filled={isMarked} />
                        {isMarked ? "Marked" : "Mark for review"}
                      </button>
                    </div>
                  </div>

                  <h3 className="mt-6 max-w-[58ch] text-[18px] font-normal leading-[1.55] tracking-[-0.01em] text-[#f2f2f0] sm:text-[21px]">
                    {question.prompt}
                  </h3>

                  <div className="mt-7 space-y-2.5">
                    {question.options.map((option, i) => {
                      const isSelected = selected === i;
                      return (
                        <button
                          key={`${current}-${option}`}
                          type="button"
                          onClick={() => selectOption(i)}
                          aria-pressed={isSelected}
                          className={`flex w-full items-center gap-3.5 rounded-full border px-3.5 py-2.5 text-left transition-all duration-200 sm:px-4 ${
                            isSelected
                              ? "border-white/35 bg-white/[0.05]"
                              : "border-white/[0.09] hover:border-white/20 hover:bg-white/[0.025]"
                          }`}
                        >
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] transition-colors ${
                              isSelected
                                ? "bg-[#f2f2f0] font-medium text-[#101110]"
                                : "bg-white/[0.06] text-[#a6a9a2]"
                            }`}
                          >
                            {OPTION_LABELS[i]}
                          </span>
                          <span
                            className={`text-[13px] sm:text-[14px] ${
                              isSelected ? "text-[#f2f2f0]" : "text-[#d6d8d3]"
                            }`}
                          >
                            {option}
                          </span>
                          {isSelected && (
                            <span className="ml-auto text-[11px] text-[#a6a9a2]">
                              Selected
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-3 flex min-h-[20px] items-center">
                    {selected !== undefined && (
                      <button
                        type="button"
                        onClick={clearAnswer}
                        className="text-[11px] text-[#8a8d87] transition-colors hover:text-[#f2f2f0]"
                      >
                        Clear selection
                      </button>
                    )}
                  </div>

                  <div className="mt-5 flex flex-col gap-4 border-t border-white/[0.07] pt-5 sm:flex-row sm:items-center">
                    <div className="flex flex-1 items-center gap-3">
                      <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/[0.08]">
                        <div
                          className="h-full rounded-full bg-[#f2f2f0] transition-all duration-500"
                          style={{ width: `${(current / TOTAL) * 100}%` }}
                        />
                      </div>
                      <span className="text-[11px] tabular-nums text-[#8a8d87]">
                        {current} / {TOTAL}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSubmitted(false);
                          setCurrent((value) => Math.max(1, value - 1));
                        }}
                        disabled={current === 1}
                        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/[0.1] px-3.5 text-[12px] text-[#c9cbc5] transition-colors hover:border-white/25 hover:text-[#f2f2f0] disabled:cursor-not-allowed disabled:opacity-35"
                      >
                        <ArrowLeftIcon className="h-3.5 w-3.5" />
                        Previous
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSubmitted(false);
                          setCurrent((value) => Math.min(TOTAL, value + 1));
                        }}
                        disabled={current === TOTAL}
                        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#f2f2f0] px-4 text-[12px] font-medium text-[#101110] transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-35"
                      >
                        Next question
                        <ArrowRightIcon className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                <aside className="border-t border-white/[0.07] bg-[#0f100f] p-4 sm:p-5 lg:border-l lg:border-t-0">
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
                    <div className="rounded-2xl border border-white/[0.07] bg-[#141514] p-4 sm:col-span-2 lg:col-span-1">
                      <div className="flex items-start justify-between">
                        <p className="text-[10px] uppercase tracking-[0.14em] text-[#777a74]">
                          Session progress
                        </p>
                        <p className="text-[10px] tabular-nums text-[#777a74]">
                          {answeredCount}/{TOTAL}
                        </p>
                      </div>
                      <p className="mt-2 text-[30px] font-medium leading-none text-[#f2f2f0]">
                        {progress}%
                      </p>
                      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
                        <div
                          className="h-full rounded-full bg-[#f2f2f0] transition-all duration-300"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:col-span-2 lg:col-span-1">
                      <div className="rounded-2xl border border-white/[0.07] bg-[#141514] p-3.5">
                        <p className="text-[10px] uppercase tracking-[0.12em] text-[#777a74]">
                          Accuracy
                        </p>
                        <p className="mt-1.5 text-[19px] font-medium leading-none text-[#f2f2f0]">
                          78%
                        </p>
                        <p className="mt-1.5 text-[10px] text-[#858881]">
                          Last 20 attempts
                        </p>
                      </div>
                      <div className="rounded-2xl border border-white/[0.07] bg-[#141514] p-3.5">
                        <p className="text-[10px] uppercase tracking-[0.12em] text-[#777a74]">
                          Streak
                        </p>
                        <p className="mt-1.5 flex items-center gap-1.5 text-[17px] font-medium leading-none text-[#f2f2f0]">
                          <FlameIcon className="h-4 w-4 text-[#b4ccb4]" />6 days
                        </p>
                        <p className="mt-1.5 text-[10px] text-[#858881]">
                          Best 14 days
                        </p>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-white/[0.07] bg-[#141514] p-4 sm:col-span-2 lg:col-span-1">
                      <div className="flex items-center justify-between">
                        <p className="text-[12px] font-medium text-[#f2f2f0]">
                          Questions
                        </p>
                        <span className="text-[10px] tabular-nums text-[#777a74]">
                          {answeredCount} answered
                        </span>
                      </div>
                      <div className="mt-3 grid grid-cols-5 gap-1.5">
                        {Array.from({ length: TOTAL }).map((_, i) => {
                          const n = i + 1;
                          const isAnswered = answers[n] !== undefined;
                          const isCurrent = n === current;
                          const isMarkedQuestion = marked.has(n);
                          return (
                            <button
                              key={n}
                              type="button"
                              onClick={() => setCurrent(n)}
                              aria-label={`Question ${n}${isAnswered ? " (answered)" : ""}${isMarkedQuestion ? " (marked)" : ""}`}
                              aria-pressed={isCurrent}
                              className={`relative flex h-8 items-center justify-center rounded-lg text-[11px] transition-colors ${
                                isCurrent
                                  ? "bg-[#f2f2f0] font-medium text-[#101110]"
                                  : isAnswered
                                    ? "bg-white/[0.09] text-[#f2f2f0] hover:bg-white/[0.14]"
                                    : "border border-white/[0.09] text-[#858881] hover:border-white/25 hover:text-[#f2f2f0]"
                              }`}
                            >
                              {n}
                              {isMarkedQuestion && (
                                <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-[#b4ccb4]" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                      <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1.5 text-[10px] text-[#858881]">
                        <span className="flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 rounded bg-[#f2f2f0]" />
                          Current
                        </span>
                        <span className="flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 rounded bg-white/[0.12]" />
                          Answered
                        </span>
                        <span className="flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 rounded border border-white/[0.16]" />
                          Unseen
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSubmitted(true)}
                        disabled={submitted}
                        className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-full bg-[#f2f2f0] py-2 text-[12px] font-medium text-[#101110] transition-colors hover:bg-white disabled:cursor-default disabled:bg-white/[0.12] disabled:text-[#a6a9a2]"
                      >
                        {submitted ? "Session submitted" : "Submit session"}
                        <CheckIcon className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </aside>
              </div>
            </div>
          </div>
          <p className="mt-5 text-center font-inter text-[11px] text-faint">
            Illustrative preview · sample data from the Ascend practice workspace
          </p>
        </Reveal>
      </div>
    </section>
  );
}
