"use client";

import { useState, useEffect, useCallback } from "react";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  FlameIcon,
} from "@/components/ui/icons";
import { getLeaderboard } from "@/lib/api/leaderboard";
import { getMe } from "@/lib/api/profile";
import { Rule } from "@/components/layout/Editorial";

const toInitials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("") || "?";

const LEADERBOARD_PAGE_SIZE = 10;

const RANKING_FILTERS = [
  { id: "score", label: "Overall" },
  { id: "questions", label: "Questions" },
  { id: "accuracy", label: "Accuracy" },
  { id: "streak", label: "Streak" },
];

const TIME_PERIODS = [
  { id: "weekly", label: "Weekly" },
  { id: "monthly", label: "Monthly" },
  { id: "alltime", label: "All time" },
];

export default function LeaderboardPage() {
  const [timePeriod, setTimePeriod] = useState("weekly");
  const [activeFilter, setActiveFilter] = useState("score");
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState([]);
  const [me, setMe] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getMe()
      .then(setMe)
      .catch(() => setMe(null));
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getLeaderboard({ period: timePeriod, sort: activeFilter });
      setRows(Array.isArray(data) ? data : data?.entries || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [timePeriod, activeFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const entries = rows.map((r) => ({
    rank: r.rank,
    userId: r.userId,
    name: r.name || "Learner",
    initials: toInitials(r.name || "Learner"),
    questionsSolved: r.solved ?? 0,
    accuracy: r.accuracy ?? 0,
    sessions: r.sessions ?? 0,
    streak: r.streak ?? 0,
    score: r.score ?? 0,
    isCurrentUser: me?.id === r.userId,
  }));
  const currentUserRank = entries.find((e) => e.isCurrentUser) || null;

  const totalPages = Math.ceil(entries.length / LEADERBOARD_PAGE_SIZE);
  const paginatedData = entries.slice(
    (page - 1) * LEADERBOARD_PAGE_SIZE,
    page * LEADERBOARD_PAGE_SIZE,
  );

  const pageNumbers = (() => {
    const pages = [];
    const maxVisible = 5;
    let start = Math.max(1, page - Math.floor(maxVisible / 2));
    let end = Math.min(totalPages, start + maxVisible - 1);
    start = Math.max(1, end - maxVisible + 1);
    for (let i = start; i <= end; i++) pages.push(i);
    return pages;
  })();

  return (
    <div className="ui-enter">
      {/* Header */}
      <header className="pb-9 pt-2">
        <p className="text-[11px] uppercase tracking-[0.14em] text-faint">
          Community
        </p>
        <h1 className="mt-3 max-w-[24ch] font-sans text-[clamp(30px,3.6vw,44px)] font-medium leading-[1.08] tracking-[-0.03em] text-ink">
          Leaderboard
          <span className="tone-line">Measure your pace.</span>
        </h1>
        <p className="mt-5 max-w-[56ch] text-[14px] leading-[1.7] text-muted-foreground">
          See how your practice compares. Rankings weigh questions solved,
          accuracy, sessions completed and streak consistency.
        </p>
      </header>

      <Rule />

      {/* Controls */}
      <div className="flex flex-col gap-5 py-8 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {RANKING_FILTERS.map((filter) => (
            <button
              key={filter.id}
              type="button"
              onClick={() => {
                setActiveFilter(filter.id);
                setPage(1);
              }}
              className={`border-b pb-1 text-[13px] transition-colors ${
                activeFilter === filter.id
                  ? "border-ink font-medium text-ink"
                  : "border-transparent text-muted-foreground hover:text-ink"
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>

        <div className="flex items-center rounded-full border border-mist bg-surface p-1">
          {TIME_PERIODS.map((period) => (
            <button
              key={period.id}
              type="button"
              onClick={() => {
                setTimePeriod(period.id);
                setPage(1);
              }}
              className={`rounded-full px-3.5 py-1.5 text-[12px] transition-colors ${
                timePeriod === period.id
                  ? "bg-ink font-medium text-white"
                  : "text-muted-foreground hover:text-ink"
              }`}
            >
              {period.label}
            </button>
          ))}
        </div>
      </div>

      <Rule />

      {/* Table */}
      <div className="mt-4">
        {loading ? (
          <p className="py-16 text-center text-13 text-muted-foreground">Loading leaderboard…</p>
        ) : error ? (
          <div className="py-16 text-center">
            <p className="text-13 text-muted-foreground">
              Couldn&apos;t load the leaderboard: {error}
            </p>
            <button
              type="button"
              onClick={load}
              className="mt-3 text-13 text-ink underline underline-offset-2"
            >
              Try again
            </button>
          </div>
        ) : entries.length > 0 ? (
          <>
            {/* Desktop table */}
            <div className="hidden lg:block">
              <div className="grid grid-cols-[48px_1fr_84px_76px_76px_64px_84px] items-center gap-3 border-b border-mist px-2 pb-2.5 text-[10px] uppercase tracking-[0.08em] text-faint">
                <span>#</span>
                <span>User</span>
                <span className="text-right">Questions</span>
                <span className="text-right">Accuracy</span>
                <span className="text-right">Sessions</span>
                <span className="text-right">Streak</span>
                <span className="text-right">Score</span>
              </div>

              <div className="divide-y divide-mist">
                {paginatedData.map((entry) => (
                  <div
                    key={entry.userId}
                    className={`grid grid-cols-[48px_1fr_84px_76px_76px_64px_84px] items-center gap-3 px-2 py-3.5 text-[12px] transition-colors ${
                      entry.isCurrentUser ? "bg-surface-soft/70" : "hover:bg-surface-soft/40"
                    }`}
                  >
                    <span
                      className={`font-sans tabular-nums ${
                        entry.rank <= 3 ? "font-semibold text-ink" : "text-muted-foreground"
                      }`}
                    >
                      {entry.rank}
                    </span>

                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-soft font-sans text-[10px] font-medium text-ink">
                        {entry.initials}
                      </span>
                      <p className="truncate text-[13px] text-ink">
                        {entry.name}
                      </p>
                      {entry.isCurrentUser && (
                        <span className="ml-1 shrink-0 rounded-full border border-mist px-2 py-0.5 text-[10px] text-muted-foreground">
                          You
                        </span>
                      )}
                    </div>

                    <span className="text-right tabular-nums text-ink">
                      {entry.questionsSolved}
                    </span>
                    <span className="text-right tabular-nums text-muted-foreground">
                      {entry.accuracy}%
                    </span>
                    <span className="text-right tabular-nums text-muted-foreground">
                      {entry.sessions}
                    </span>
                    <span className="flex items-center justify-end gap-1 tabular-nums text-muted-foreground">
                      <FlameIcon className="h-3 w-3 text-faint" />
                      {entry.streak}
                    </span>
                    <span className="text-right font-medium tabular-nums text-ink">
                      {entry.score.toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Mobile cards */}
            <div className="divide-y divide-mist lg:hidden">
              {paginatedData.map((entry) => (
                <div
                  key={entry.userId}
                  className={`flex items-center gap-3 px-1 py-3.5 ${
                    entry.isCurrentUser ? "bg-surface-soft/70" : ""
                  }`}
                >
                  <span
                    className={`w-5 shrink-0 font-sans text-[12px] tabular-nums ${
                      entry.rank <= 3 ? "font-semibold text-ink" : "text-muted-foreground"
                    }`}
                  >
                    {entry.rank}
                  </span>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-soft font-sans text-[10px] font-medium text-ink">
                    {entry.initials}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] text-ink">
                      {entry.name}
                      {entry.isCurrentUser && (
                        <span className="ml-1.5 text-[10px] text-muted-foreground">(You)</span>
                      )}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {entry.questionsSolved} solved · {entry.accuracy}% · {entry.streak}d streak
                    </p>
                  </div>
                  <span className="shrink-0 font-sans text-[13px] font-medium tabular-nums text-ink">
                    {entry.score.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-6 flex items-center justify-center gap-1.5">
                <button
                  type="button"
                  aria-label="Previous page"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-surface-soft hover:text-ink disabled:opacity-30"
                >
                  <ChevronLeftIcon className="h-4 w-4" />
                </button>
                {pageNumbers.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPage(p)}
                    className={`flex h-7 w-7 items-center justify-center rounded-full text-[12px] tabular-nums transition-colors ${
                      page === p
                        ? "bg-ink font-medium text-white"
                        : "text-muted-foreground hover:bg-surface-soft hover:text-ink"
                    }`}
                  >
                    {p}
                  </button>
                ))}
                <button
                  type="button"
                  aria-label="Next page"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-surface-soft hover:text-ink disabled:opacity-30"
                >
                  <ChevronRightIcon className="h-4 w-4" />
                </button>
              </div>
            )}

            <p className="mt-4 text-center text-[11px] text-faint">
              Showing {(page - 1) * LEADERBOARD_PAGE_SIZE + 1}–
              {Math.min(page * LEADERBOARD_PAGE_SIZE, entries.length)} of{" "}
              {entries.length} learners
            </p>
          </>
        ) : (
          <div className="py-20 text-center">
            <p className="text-[14px] font-medium text-ink">No rankings yet</p>
            <p className="mt-1.5 text-[12px] text-muted-foreground">
              Solve questions in this period to join the board.
            </p>
          </div>
        )}
      </div>

      {/* Your rank */}
      <section className="mt-12 border-t border-mist pt-10">
        <div className="text-center">
          <h2 className="font-sans text-[16px] font-semibold leading-tight tracking-[-0.02em] text-ink">
            Your rank
          </h2>
          <p className="mt-1 text-[12px] text-muted-foreground">
            Where you stand in this period
          </p>
        </div>

        <div className="mx-auto mt-6 max-w-[560px] rounded-2xl border border-mist bg-surface px-6 py-5">
          {currentUserRank ? (
            <div className="flex flex-col items-center gap-5 text-center">
              <div className="flex items-center gap-3">
                <span className="font-sans text-[24px] font-semibold leading-none tracking-[-0.02em] text-ink">
                  #{currentUserRank.rank}
                </span>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-soft font-sans text-[11px] font-medium text-ink">
                  {currentUserRank.initials}
                </span>
                <div className="text-left">
                  <p className="text-[13px] font-medium text-ink">{currentUserRank.name}</p>
                  <p className="text-[11px] text-muted-foreground">Your current position</p>
                </div>
              </div>

              <div className="grid w-full grid-cols-2 gap-x-4 gap-y-4 border-t border-mist pt-5 sm:grid-cols-5">
                <MiniStat value={currentUserRank.questionsSolved} label="Questions" />
                <MiniStat value={`${currentUserRank.accuracy}%`} label="Accuracy" />
                <MiniStat value={currentUserRank.sessions} label="Sessions" />
                <MiniStat value={currentUserRank.streak} label="Streak" />
                <MiniStat value={currentUserRank.score.toLocaleString()} label="Score" />
              </div>
            </div>
          ) : (
            <p className="text-center text-[12px] text-muted-foreground">
              {loading
                ? "…"
                : "Not ranked in this period yet — solve questions to join the board."}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}

function MiniStat({ value, label }) {
  return (
    <div className="text-center">
      <p className="font-sans text-[16px] font-semibold leading-none tabular-nums tracking-[-0.02em] text-ink">
        {value}
      </p>
      <p className="mt-1.5 text-[10px] uppercase tracking-[0.08em] text-muted-foreground">
        {label}
      </p>
    </div>
  );
}
