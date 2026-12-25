"use client";

import { useState, useMemo, use, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeftIcon, SearchIcon, ArrowRightIcon } from "@/components/ui/icons";
import { getTopics, getSubtopics } from "@/lib/api/topics";
import { getQuestions } from "@/lib/api/questions";
import { getProgress } from "@/lib/api/profile";
import { startSession } from "@/lib/api/practice";
import { Rule } from "@/components/layout/Editorial";

const DIFF_LABEL = { EASY: "Easy", MEDIUM: "Medium", HARD: "Hard" };
const DIFF_DOT = {
  Easy: "bg-[#5f8b66]",
  Medium: "bg-[#a97d3c]",
  Hard: "bg-[#b34048]",
};

const FILTER_OPTIONS = [
  { value: "all", label: "All" },
  { value: "EASY", label: "Easy" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HARD", label: "Hard" },
];

export default function SubtopicPracticePage({ params }) {
  const { topicId, subtopicId } = use(params);
  const router = useRouter();

  const [topic, setTopic] = useState(null);
  const [subtopic, setSubtopic] = useState(null);
  const [questions, setQuestions] = useState(null);
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState("");

  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [mode, setMode] = useState("PRACTICE");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [allTopics, subs, qs, prog] = await Promise.all([
        getTopics(),
        getSubtopics(topicId),
        getQuestions(subtopicId),
        getProgress().catch(() => null),
      ]);
      setTopic(allTopics.find((t) => t.id === topicId) || null);
      setSubtopic(subs.find((s) => s.id === subtopicId) || null);
      setQuestions(qs);
      setProgress(
        prog?.subtopics?.find((s) => s.id === subtopicId) || null,
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [topicId, subtopicId]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    let list = questions || [];
    if (filter !== "all") list = list.filter((q) => q.difficulty === filter);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((item) => item.title.toLowerCase().includes(q));
    }
    return list;
  }, [questions, filter, search]);

  const handleStart = async () => {
    if (starting) return;
    setStarting(true);
    setStartError("");
    try {
      const session = await startSession({ subtopicId, mode });
      router.push(`/practice/session?sessionId=${session.id}`);
    } catch (err) {
      setStartError(err.message);
      setStarting(false);
    }
  };

  if (loading) {
    return <p className="py-16 text-center text-13 text-muted-foreground">Loading subtopic…</p>;
  }

  if (error || !topic || !subtopic) {
    return (
      <div className="py-16 text-center">
        <p className="text-13 text-muted-foreground">
          {error ? `Couldn't load this subtopic: ${error}` : "Subtopic not found."}
        </p>
        <div className="mt-4 flex items-center justify-center gap-4">
          <Link
            href="/topics"
            className="inline-flex items-center gap-1 text-[12px] text-ink underline underline-offset-2"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" />
            Back to Topics
          </Link>
          {error && (
            <button
              type="button"
              onClick={load}
              className="text-[12px] text-muted-foreground underline underline-offset-2 hover:text-ink"
            >
              Try again
            </button>
          )}
        </div>
      </div>
    );
  }

  const solved = progress?.solved ?? 0;
  const total = progress?.total ?? questions.length;
  const accuracy = progress?.accuracy ?? 0;
  const questionCount = questions.length;
  const canStart = total > 0;

  return (
    <div className="ui-enter">
      <Link
        href={`/topics/${topicId}`}
        className="inline-flex items-center gap-1.5 text-[12px] text-muted-foreground transition-colors hover:text-ink"
      >
        <ArrowLeftIcon className="h-3.5 w-3.5" />
        {topic.title}
      </Link>

      {/* Header */}
      <header className="pb-8 pt-6">
        <p className="text-[11px] uppercase tracking-[0.14em] text-faint">
          {topic.title}
        </p>
        <h1 className="mt-3 max-w-[26ch] font-sans text-[clamp(30px,3.6vw,44px)] font-medium leading-[1.08] tracking-[-0.03em] text-ink">
          {subtopic.title}
        </h1>
        <p className="mt-4 text-[12px] text-muted-foreground">
          {questionCount} question{questionCount !== 1 ? "s" : ""}
          <span className="mx-1.5 text-faint">·</span>
          {solved} solved
          <span className="mx-1.5 text-faint">·</span>
          {accuracy}% accuracy
        </p>

        {/* Actions */}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <div className="flex items-center rounded-full border border-mist bg-surface p-1">
            {["PRACTICE", "TEST"].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`rounded-full px-4 py-1.5 text-[12px] transition-colors ${
                  mode === m
                    ? "bg-ink font-medium text-white"
                    : "text-muted-foreground hover:text-ink"
                }`}
              >
                {m === "PRACTICE" ? "Practice" : "Test"}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="btn-cta-primary disabled:cursor-not-allowed disabled:opacity-40"
            onClick={handleStart}
            disabled={starting || !canStart}
          >
            {starting ? "Starting…" : canStart ? "Start session" : "No questions yet"}
            <ArrowRightIcon className="h-3.5 w-3.5" />
          </button>
        </div>
        {startError && <p className="mt-3 text-[12px] text-danger">{startError}</p>}
      </header>

      <Rule />

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 py-6">
        <div className="flex items-center gap-1">
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setFilter(opt.value)}
              className={`rounded-full px-3 py-1 text-[12px] transition-colors ${
                filter === opt.value
                  ? "bg-surface-soft font-medium text-ink"
                  : "text-muted-foreground hover:text-ink"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden text-[11px] tabular-nums text-faint sm:inline">
            {filtered.length} of {questionCount}
          </span>
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
            <input
              type="text"
              placeholder="Search questions"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-40 border-0 bg-transparent py-1 pl-7 pr-2 text-[12px] text-ink placeholder:text-faint focus:outline-none sm:w-48"
            />
          </div>
        </div>
      </div>

      {/* Question list */}
      {filtered.length > 0 ? (
        <div className="mt-4 divide-y divide-mist">
          {filtered.map((q, i) => {
            const label = DIFF_LABEL[q.difficulty] || q.difficulty;
            return (
              <div
                key={q.id}
                className="pop-in flex items-start justify-between gap-4 px-1 py-3.5"
                style={{ animationDelay: `${Math.min(i, 10) * 28}ms` }}
              >
                <div className="flex min-w-0 flex-1 items-baseline gap-3">
                  <span className="w-6 shrink-0 font-sans text-[11px] tabular-nums text-faint">
                    Q{String(i + 1).padStart(2, "0")}
                  </span>
                  <p className="min-w-0 flex-1 text-[13px] leading-[1.55] text-ink">
                    {q.title}
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 pt-0.5 text-[11px] text-muted-foreground">
                  <span className={`h-1.5 w-1.5 rounded-full ${DIFF_DOT[label] ?? "bg-faint"}`} />
                  {label}
                </span>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="mt-6 rounded-2xl border border-dashed border-mist px-6 py-16 text-center">
          <p className="text-[14px] font-medium text-ink">
            {questionCount === 0 ? "Questions are coming soon" : "No questions match your filters"}
          </p>
          <p className="mt-1.5 text-[12px] text-muted-foreground">
            {questionCount === 0
              ? "This subtopic doesn't have any practice questions yet."
              : "Try a different difficulty or clear the search."}
          </p>
          {(filter !== "all" || search) && (
            <button
              type="button"
              onClick={() => {
                setFilter("all");
                setSearch("");
              }}
              className="mt-4 text-[12px] text-ink underline underline-offset-2"
            >
              Clear filters
            </button>
          )}
        </div>
      )}
    </div>
  );
}
