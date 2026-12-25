"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import Link from "next/link";
import { ArrowRightIcon, SearchIcon } from "@/components/ui/icons";
import { Rule } from "@/components/layout/Editorial";
import { getTopics } from "@/lib/api/topics";
import { getProgress } from "@/lib/api/profile";

const CATEGORIES = [
  { id: "all", label: "All" },
  { id: "quant", label: "Quantitative", match: "quantitative" },
  { id: "logical", label: "Logical", match: "logical" },
  { id: "verbal", label: "Verbal", match: "verbal" },
];

function categoryOf(topic) {
  const desc = (topic.description || "").toLowerCase();
  const found = CATEGORIES.find((c) => c.match && desc.startsWith(c.match));
  return found?.id ?? "other";
}

export default function TopicsPage() {
  const [topics, setTopics] = useState(null);
  const [progressByTopic, setProgressByTopic] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("az");
  const [category, setCategory] = useState("all");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [list, progress] = await Promise.all([
        getTopics(),
        getProgress().catch(() => null),
      ]);
      setTopics(list);
      const map = {};
      for (const t of progress?.topics || []) map[t.id] = t;
      setProgressByTopic(map);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const rows = useMemo(() => {
    const enriched = (topics || []).map((t) => {
      const totalQuestions = t.subtopics.reduce(
        (s, sub) => s + (sub._count?.questions ?? 0),
        0,
      );
      const p = progressByTopic[t.id];
      const percent = p ? p.progress : 0;
      return { ...t, totalQuestions, percent, category: categoryOf(t) };
    });

    let list = enriched;
    if (category !== "all") list = list.filter((t) => t.category === category);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          (t.description || "").toLowerCase().includes(q) ||
          t.subtopics.some((s) => s.title.toLowerCase().includes(q)),
      );
    }

    switch (sort) {
      case "za":
        list = [...list].sort((a, b) => b.title.localeCompare(a.title));
        break;
      case "most":
        list = [...list].sort((a, b) => b.totalQuestions - a.totalQuestions);
        break;
      case "least":
        list = [...list].sort((a, b) => a.totalQuestions - b.totalQuestions);
        break;
      default:
        list = [...list].sort((a, b) => a.title.localeCompare(b.title));
    }
    return list;
  }, [topics, progressByTopic, search, sort, category]);

  if (loading) {
    return (
      <p className="py-16 text-center text-13 text-muted-foreground">
        Loading topics…
      </p>
    );
  }

  if (error || !topics) {
    return (
      <div className="py-16 text-center">
        <p className="text-13 text-muted-foreground">
          Couldn&apos;t load topics: {error}
        </p>
        <button
          type="button"
          onClick={load}
          className="mt-3 text-13 text-ink underline underline-offset-2"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="ui-enter">
      {/* Header */}
      <header className="pb-9 pt-2">
        <p className="text-[11px] uppercase tracking-[0.14em] text-faint">
          Library
        </p>
        <h1 className="mt-3 max-w-[24ch] font-sans text-[clamp(30px,3.6vw,44px)] font-medium leading-[1.08] tracking-[-0.03em] text-ink">
          Topics
          <span className="tone-line">Pick a thread and pull.</span>
        </h1>
        <p className="mt-5 max-w-[52ch] text-[14px] leading-[1.7] text-muted-foreground">
          Explore aptitude topics, see how much you&apos;ve covered, and jump
          into the subtopic you want to work on next.
        </p>
      </header>

      <Rule />

      {/* Filters */}
      <div className="flex flex-col gap-5 py-8 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`border-b pb-1 text-[13px] transition-colors ${
                category === c.id
                  ? "border-ink font-medium text-ink"
                  : "border-transparent text-muted-foreground hover:text-ink"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="relative w-full max-w-[300px]">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
            <input
              type="text"
              placeholder="Search topics or subtopics"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bevel-input min-h-[36px] rounded-full py-2 pl-9 text-[13px]"
            />
          </div>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="cursor-pointer bg-transparent pr-1 text-[12px] text-muted-foreground focus:outline-none"
            aria-label="Sort topics"
          >
            <option value="az">Sort: A – Z</option>
            <option value="za">Sort: Z – A</option>
            <option value="most">Most questions</option>
            <option value="least">Least questions</option>
          </select>
        </div>
      </div>

      <Rule />

      {/* Topic list */}
      {rows.length > 0 ? (
        <div className="divide-y divide-mist">
          {rows.map((topic, idx) => (
            <Link
              key={topic.id}
              href={`/topics/${topic.id}`}
              className="group -mx-3 flex items-center gap-5 px-3 py-4 transition-colors hover:bg-surface-soft/60"
            >
              <span className="w-6 shrink-0 font-sans text-[11px] tabular-nums text-faint">
                {String(idx + 1).padStart(2, "0")}
              </span>

              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-medium tracking-[-0.01em] text-ink">
                  {topic.title}
                </p>
                <p className="mt-0.5 truncate text-[12px] text-muted-foreground">
                  {topic.description}
                </p>
              </div>

              <div className="hidden shrink-0 text-right text-[12px] text-muted-foreground sm:block">
                <p>
                  {topic.subtopics.length} subtopic
                  {topic.subtopics.length !== 1 ? "s" : ""}
                </p>
                <p>{topic.totalQuestions} questions</p>
              </div>

              <div className="hidden w-[110px] shrink-0 items-center gap-2 md:flex">
                <div className="h-[3px] w-full overflow-hidden rounded-full bg-surface-soft">
                  <div
                    className="h-full rounded-full bg-ink transition-all"
                    style={{ width: `${topic.percent}%` }}
                  />
                </div>
                <span className="w-8 shrink-0 text-right text-[11px] tabular-nums text-muted-foreground">
                  {topic.percent}%
                </span>
              </div>

              <ArrowRightIcon className="h-3.5 w-3.5 shrink-0 text-faint transition-all group-hover:translate-x-0.5 group-hover:text-ink" />
            </Link>
          ))}
        </div>
      ) : (
        <div className="py-20 text-center">
          <p className="text-13 text-muted-foreground">
            {search
              ? "No topics match your search."
              : "No topics in this category yet."}
          </p>
          {(search || category !== "all") && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setCategory("all");
              }}
              className="mt-3 text-[12px] text-ink underline underline-offset-2"
            >
              Clear filters
            </button>
          )}
        </div>
      )}

      <Rule />
    </div>
  );
}
