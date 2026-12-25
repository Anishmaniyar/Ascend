"use client";

import { useState, useMemo, use, useEffect, useCallback } from "react";
import Link from "next/link";
import { ArrowLeftIcon, ArrowRightIcon, SearchIcon } from "@/components/ui/icons";
import { getTopics, getSubtopics } from "@/lib/api/topics";
import { getProgress } from "@/lib/api/profile";
import { Rule } from "@/components/layout/Editorial";

const SORT_OPTIONS = [
  { value: "az", label: "Sort: A – Z" },
  { value: "za", label: "Sort: Z – A" },
  { value: "most", label: "Most questions" },
  { value: "least", label: "Least questions" },
];

export default function SubtopicsPage({ params }) {
  const { topicId } = use(params);

  const [topics, setTopics] = useState(null);
  const [subtopics, setSubtopics] = useState(null);
  const [progressBySubtopic, setProgressBySubtopic] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("az");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [allTopics, subs, progress] = await Promise.all([
        getTopics(),
        getSubtopics(topicId),
        getProgress().catch(() => null),
      ]);
      setTopics(allTopics);
      setSubtopics(subs);
      const map = {};
      for (const s of progress?.subtopics || []) map[s.id] = s;
      setProgressBySubtopic(map);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [topicId]);

  useEffect(() => {
    load();
  }, [load]);

  const topic = (topics || []).find((t) => t.id === topicId);

  const filtered = useMemo(() => {
    if (!subtopics) return [];
    let list = subtopics.filter((s) =>
      s.title.toLowerCase().includes(search.toLowerCase()),
    );
    const count = (s) => s._count?.questions ?? 0;
    switch (sort) {
      case "za":
        list = [...list].sort((a, b) => b.title.localeCompare(a.title));
        break;
      case "most":
        list = [...list].sort((a, b) => count(b) - count(a));
        break;
      case "least":
        list = [...list].sort((a, b) => count(a) - count(b));
        break;
      default:
        list = [...list].sort((a, b) => a.title.localeCompare(b.title));
    }
    return list;
  }, [subtopics, search, sort]);

  if (loading) {
    return <p className="py-16 text-center text-13 text-muted-foreground">Loading subtopics…</p>;
  }

  if (error || !subtopics || !topic) {
    return (
      <div className="py-16 text-center">
        <p className="text-13 text-muted-foreground">
          {error ? `Couldn't load this topic: ${error}` : "Topic not found."}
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

  const totalQuestions = subtopics.reduce(
    (sum, s) => sum + (s._count?.questions ?? 0),
    0,
  );

  return (
    <div className="ui-enter">
      <Link
        href="/topics"
        className="inline-flex items-center gap-1.5 text-[12px] text-muted-foreground transition-colors hover:text-ink"
      >
        <ArrowLeftIcon className="h-3.5 w-3.5" />
        All Topics
      </Link>

      {/* Header */}
      <header className="pb-8 pt-6">
        <p className="text-[11px] uppercase tracking-[0.14em] text-faint">
          Topic
        </p>
        <h1 className="mt-3 max-w-[26ch] font-sans text-[clamp(30px,3.6vw,44px)] font-medium leading-[1.08] tracking-[-0.03em] text-ink">
          {topic.title}
        </h1>
        <p className="mt-4 max-w-[56ch] text-[14px] leading-[1.7] text-muted-foreground">
          {topic.description || "Choose a subtopic to start practicing."}
        </p>
        <p className="mt-3 text-[11px] uppercase tracking-[0.1em] text-faint">
          {subtopics.length} subtopic{subtopics.length !== 1 ? "s" : ""} ·{" "}
          {totalQuestions} question{totalQuestions !== 1 ? "s" : ""}
        </p>
      </header>

      <Rule />

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 py-6">
        <div className="relative w-full max-w-[220px]">
          <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
          <input
            type="text"
            placeholder="Search subtopics"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full border-0 bg-transparent py-1 pl-7 pr-2 text-[12px] text-ink placeholder:text-faint focus:outline-none"
          />
        </div>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="cursor-pointer bg-transparent text-[12px] text-muted-foreground focus:outline-none"
          aria-label="Sort subtopics"
        >
          {SORT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Subtopic list */}
      {filtered.length > 0 ? (
        <div className="divide-y divide-mist">
          {filtered.map((subtopic, idx) => {
            const p = progressBySubtopic[subtopic.id];
            const solved = p?.solved ?? 0;
            const total = p?.total ?? subtopic._count?.questions ?? 0;
            const pct = total > 0 ? Math.round((solved / total) * 100) : 0;
            const count = subtopic._count?.questions ?? 0;

            return (
              <Link
                key={subtopic.id}
                href={`/topics/${topicId}/${subtopic.id}`}
                className="group flex items-center gap-5 px-2 py-4 transition-colors hover:bg-surface-soft/60"
              >
                <span className="w-6 shrink-0 font-sans text-[11px] tabular-nums text-faint">
                  {String(idx + 1).padStart(2, "0")}
                </span>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-medium tracking-[-0.01em] text-ink">
                    {subtopic.title}
                  </p>
                  {subtopic.description && subtopic.description !== subtopic.title && (
                    <p className="mt-0.5 truncate text-[12px] text-muted-foreground">
                      {subtopic.description}
                    </p>
                  )}
                </div>

                <span className="hidden w-20 shrink-0 text-right text-[12px] text-muted-foreground sm:block">
                  {count} question{count !== 1 ? "s" : ""}
                </span>

                <div className="hidden w-[110px] shrink-0 items-center gap-2 md:flex">
                  <div className="h-[3px] w-full overflow-hidden rounded-full bg-surface-soft">
                    <div
                      className="h-full rounded-full bg-ink transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-8 shrink-0 text-right text-[11px] tabular-nums text-muted-foreground">
                    {pct}%
                  </span>
                </div>

                <ArrowRightIcon className="h-3.5 w-3.5 shrink-0 text-faint transition-all group-hover:translate-x-0.5 group-hover:text-ink" />
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="py-20 text-center">
          <p className="text-13 text-muted-foreground">
            {search ? "No subtopics match your search." : "No subtopics found."}
          </p>
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="mt-3 text-[12px] text-ink underline underline-offset-2"
            >
              Clear search
            </button>
          )}
        </div>
      )}
    </div>
  );
}
