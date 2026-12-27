"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  ClockIcon,
  ClipboardCheckIcon,
  TargetIcon,
  ArrowRightIcon,
} from "@/components/ui/icons";
import { getPracticeHistory } from "@/lib/api/profile";

function BookIcon(props) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    >
      <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
    </svg>
  );
}

const ROWS_PER_PAGE = 8;

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString("en-IN", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatTime(dateStr) {
  return new Date(dateStr).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getPerformanceLabel(accuracy) {
  if (accuracy >= 85) return { text: "Excellent", tone: "app-tag--positive" };
  if (accuracy >= 70) return { text: "Good", tone: "" };
  if (accuracy >= 50) return { text: "Average", tone: "app-tag--warning" };
  return { text: "Needs Work", tone: "app-tag--negative" };
}

function formatDuration(ms) {
  if (ms == null || ms < 0) return "—";
  const totalSec = Math.round(ms / 1000);
  const minutes = Math.floor(totalSec / 60);
  const seconds = totalSec % 60;
  if (minutes === 0) return `${seconds}s`;
  return `${minutes}m ${String(seconds).padStart(2, "0")}s`;
}

export default function PracticeHistoryPage() {
  const [rows, setRows] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [topicFilter, setTopicFilter] = useState("All Topics");
  const [subtopicFilter, setSubtopicFilter] = useState("All Subtopics");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const history = await getPracticeHistory();
      setRows(
        history.map((item) => ({
          id: item.sessionId,
          topic: item.topic,
          subtopic: item.subtopic,
          mode: item.mode,
          score: item.score,
          total: item.questionsAttempted,
          accuracy: item.accuracy || 0,
          durationMs: item.durationMs,
          timeTaken: formatDuration(item.durationMs),
          date: item.completedAt,
        })),
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const topics = useMemo(
    () => ["All Topics", ...new Set((rows || []).map((row) => row.topic))],
    [rows],
  );
  const subtopics = useMemo(
    () => [
      "All Subtopics",
      ...new Set(
        (rows || [])
          .filter((row) => topicFilter === "All Topics" || row.topic === topicFilter)
          .map((row) => row.subtopic),
      ),
    ],
    [rows, topicFilter],
  );

  const filtered = useMemo(() => {
    let list = [...(rows || [])];
    if (topicFilter !== "All Topics") {
      list = list.filter((row) => row.topic === topicFilter);
    }
    if (subtopicFilter !== "All Subtopics") {
      list = list.filter((row) => row.subtopic === subtopicFilter);
    }
    if (dateFrom) {
      list = list.filter((row) => new Date(row.date) >= new Date(dateFrom));
    }
    if (dateTo) {
      list = list.filter(
        (row) => new Date(row.date) <= new Date(`${dateTo}T23:59:59`),
      );
    }
    return list;
  }, [rows, topicFilter, subtopicFilter, dateFrom, dateTo]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ROWS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = filtered.slice(
    (safePage - 1) * ROWS_PER_PAGE,
    safePage * ROWS_PER_PAGE,
  );

  const hasFilters =
    topicFilter !== "All Topics" ||
    subtopicFilter !== "All Subtopics" ||
    dateFrom ||
    dateTo;

  const clearFilters = () => {
    setTopicFilter("All Topics");
    setSubtopicFilter("All Subtopics");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  };

  const summary = useMemo(() => {
    const list = rows || [];
    const questions = list.reduce((sum, row) => sum + (row.total || 0), 0);
    const solved = list.reduce((sum, row) => sum + (row.score || 0), 0);
    const avgAccuracy = list.length
      ? Math.round(list.reduce((sum, row) => sum + row.accuracy, 0) / list.length)
      : 0;
    return { questions, solved, avgAccuracy };
  }, [rows]);

  if (loading) {
    return (
      <div className="app-page">
        <div className="app-empty">Loading practice history…</div>
      </div>
    );
  }

  if (error || !rows) {
    return (
      <div className="app-page">
        <div className="app-empty">
          <strong>Couldn&apos;t load practice history</strong>
          <span>{error}</span>
          <button type="button" onClick={load} className="abtn abtn--sm mt-2">
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="app-page ui-enter">
      <header className="app-head">
        <div className="app-head__copy">
          <span className="app-eyebrow">Archive</span>
          <h1 className="app-title">
            Practice History
            <span>Review your practice sessions and track your learning journey.</span>
          </h1>
          <p className="app-sub">
            Every completed session, with score, accuracy, time taken and the
            topic it covered.
          </p>
        </div>
      </header>

      <section className="app-kpis" aria-label="Practice summary">
        <div className="app-kpi">
          <span className="app-kpi__label">
            <BookIcon /> Sessions
          </span>
          <span className="app-kpi__value">{rows.length}</span>
          <span className="app-kpi__hint">Completed</span>
        </div>
        <div className="app-kpi">
          <span className="app-kpi__label">
            <ClipboardCheckIcon /> Questions
          </span>
          <span className="app-kpi__value">{summary.questions}</span>
          <span className="app-kpi__hint">{summary.solved} correct</span>
        </div>
        <div className="app-kpi">
          <span className="app-kpi__label">
            <TargetIcon /> Avg. accuracy
          </span>
          <span className="app-kpi__value">{summary.avgAccuracy}%</span>
          <span className="app-kpi__hint">Across all sessions</span>
        </div>
      </section>

      <div className="app-toolbar">
        <div className="app-toolbar__group">
          <select
            value={topicFilter}
            onChange={(event) => {
              setTopicFilter(event.target.value);
              setSubtopicFilter("All Subtopics");
              setPage(1);
            }}
            className="app-select"
            aria-label="Filter by topic"
          >
            {topics.map((topic) => (
              <option key={topic} value={topic}>
                {topic}
              </option>
            ))}
          </select>
          <select
            value={subtopicFilter}
            onChange={(event) => {
              setSubtopicFilter(event.target.value);
              setPage(1);
            }}
            className="app-select"
            aria-label="Filter by subtopic"
          >
            {subtopics.map((subtopic) => (
              <option key={subtopic} value={subtopic}>
                {subtopic}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={dateFrom}
            onChange={(event) => {
              setDateFrom(event.target.value);
              setPage(1);
            }}
            className="app-input w-auto"
            aria-label="From date"
          />
          <span className="text-[11px] text-faint">to</span>
          <input
            type="date"
            value={dateTo}
            onChange={(event) => {
              setDateTo(event.target.value);
              setPage(1);
            }}
            className="app-input w-auto"
            aria-label="To date"
          />
        </div>
        {hasFilters && (
          <button type="button" onClick={clearFilters} className="app-link">
            Clear filters
          </button>
        )}
      </div>

      <section className="app-panel">
        <div className="app-panel__head">
          <h2 className="app-panel__title">Sessions</h2>
          <span className="app-panel__meta">
            {filtered.length} result{filtered.length === 1 ? "" : "s"}
          </span>
        </div>

        {filtered.length > 0 ? (
          <>
            <div className="app-scroll">
              <table className="app-table">
                <thead>
                  <tr>
                    <th>Session</th>
                    <th>Topic</th>
                    <th>Score</th>
                    <th>Accuracy</th>
                    <th>Time taken</th>
                    <th>Date</th>
                    <th aria-label="Action" />
                  </tr>
                </thead>
                <tbody>
                  {paginatedRows.map((session) => {
                    const perf = getPerformanceLabel(session.accuracy);
                    return (
                      <tr key={session.id}>
                        <td>
                          <Link
                            href={`/practice-history/${session.id}`}
                            className="flex items-center gap-2.5"
                          >
                            <span className="app-row__icon">
                              <BookIcon />
                            </span>
                            <span className="flex min-w-0 flex-col">
                              <span className="app-table__primary">
                                {session.mode === "TEST" ? "Test" : "Practice"}{" "}
                                Session
                              </span>
                              <span className="text-[10.5px] text-faint">
                                {session.total} questions
                              </span>
                            </span>
                          </Link>
                        </td>
                        <td>
                          <span className="flex flex-col">
                            <span className="app-table__primary">
                              {session.topic}
                            </span>
                            <span className="text-[10.5px] text-faint">
                              {session.subtopic}
                            </span>
                          </span>
                        </td>
                        <td>
                          <span className="flex flex-col items-start gap-1">
                            <span className="app-table__num app-table__primary">
                              {session.score} / {session.total}
                            </span>
                            <span className={`app-tag ${perf.tone}`}>
                              {perf.text}
                            </span>
                          </span>
                        </td>
                        <td>
                          <span className="app-bar min-w-[90px]">
                            <span className="app-bar__meta">
                              <span>{perf.text}</span>
                              <strong>{session.accuracy}%</strong>
                            </span>
                            <span className="app-bar__track">
                              <i style={{ width: `${session.accuracy}%` }} />
                            </span>
                          </span>
                        </td>
                        <td>
                          <span className="inline-flex items-center gap-1.5">
                            <ClockIcon className="h-3.5 w-3.5 text-faint" />
                            {session.timeTaken}
                          </span>
                        </td>
                        <td>
                          <span className="flex flex-col">
                            <span>{formatDate(session.date)}</span>
                            <span className="text-[10.5px] text-faint">
                              {formatTime(session.date)}
                            </span>
                          </span>
                        </td>
                        <td className="text-right">
                          <Link
                            href={`/practice-history/${session.id}`}
                            className="abtn abtn--sm"
                          >
                            View
                            <ArrowRightIcon />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="app-panel__foot flex flex-wrap items-center justify-between gap-3">
              <span>
                Showing {(safePage - 1) * ROWS_PER_PAGE + 1}–
                {Math.min(safePage * ROWS_PER_PAGE, filtered.length)} of{" "}
                {filtered.length} session{filtered.length === 1 ? "" : "s"}
              </span>
              {totalPages > 1 && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    className="abtn abtn--sm"
                    disabled={safePage === 1}
                    onClick={() => setPage((value) => Math.max(1, value - 1))}
                  >
                    Previous
                  </button>
                  <span className="px-2 text-[11px] text-muted">
                    {safePage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    className="abtn abtn--sm"
                    disabled={safePage === totalPages}
                    onClick={() =>
                      setPage((value) => Math.min(totalPages, value + 1))
                    }
                  >
                    Next
                  </button>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="app-empty">
            <strong>
              {hasFilters
                ? "No sessions match your filters"
                : "No practice history yet"}
            </strong>
            <span>
              {hasFilters
                ? "Try another topic, subtopic or date range."
                : "Complete a practice session to see it here."}
            </span>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="abtn abtn--sm mt-2"
              >
                Clear all filters
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
