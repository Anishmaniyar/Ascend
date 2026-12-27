"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  ArrowRightIcon,
  SearchIcon,
  ClockIcon,
  PlayIcon,
  RotateCcwIcon,
  BuildingIcon,
  ClipboardCheckIcon,
  ChartIcon,
} from "@/components/ui/icons";
import { getSheets } from "@/lib/api/topics";

const DIFF_LABEL = { EASY: "Easy", MEDIUM: "Medium", HARD: "Hard" };
const DIFF_TAG = {
  EASY: "app-tag--positive",
  MEDIUM: "app-tag--warning",
  HARD: "app-tag--negative",
};
const DIFF_ORDER = { EASY: 1, MEDIUM: 2, HARD: 3 };
const SHEETS_PER_PAGE = 8;

const DIFF_OPTIONS = [
  { value: "all", label: "All Difficulties" },
  { value: "EASY", label: "Easy" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HARD", label: "Hard" },
];
const QUESTION_OPTIONS = [
  { value: "all", label: "All Questions" },
  { value: "small", label: "1 – 15" },
  { value: "medium", label: "16 – 22" },
  { value: "large", label: "23 +" },
];
const STATUS_OPTIONS = [
  { value: "all", label: "All Status" },
  { value: "not-started", label: "Not Started" },
  { value: "in-progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
];
const SORT_OPTIONS = [
  { value: "az", label: "A – Z" },
  { value: "za", label: "Z – A" },
  { value: "difficulty-asc", label: "Difficulty ↑" },
  { value: "difficulty-desc", label: "Difficulty ↓" },
  { value: "progress", label: "Progress" },
];

function statusOf(sheet) {
  if (sheet.questionCount > 0 && sheet.solved >= sheet.questionCount) {
    return "completed";
  }
  if (sheet.solved > 0) return "in-progress";
  return "not-started";
}

export default function SheetsPage() {
  const [rows, setRows] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeCompany, setActiveCompany] = useState(null);
  const [diffFilter, setDiffFilter] = useState("all");
  const [questionFilter, setQuestionFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sort, setSort] = useState("az");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setRows(await getSheets());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const companies = useMemo(
    () => [...new Set((rows || []).map((row) => row.companyName))].sort(),
    [rows],
  );

  const filtered = useMemo(() => {
    let list = [...(rows || [])];
    if (activeCompany) {
      list = list.filter((row) => row.companyName === activeCompany);
    }
    if (diffFilter !== "all") {
      list = list.filter((row) => row.difficulty === diffFilter);
    }
    if (questionFilter !== "all") {
      list = list.filter((row) => {
        if (questionFilter === "small") return row.questionCount <= 15;
        if (questionFilter === "medium") {
          return row.questionCount >= 16 && row.questionCount <= 22;
        }
        return row.questionCount >= 23;
      });
    }
    if (statusFilter !== "all") {
      list = list.filter((row) => statusOf(row) === statusFilter);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (row) =>
          row.title.toLowerCase().includes(q) ||
          row.companyName.toLowerCase().includes(q) ||
          (row.description || "").toLowerCase().includes(q),
      );
    }

    switch (sort) {
      case "za":
        list.sort((a, b) => b.title.localeCompare(a.title));
        break;
      case "difficulty-asc":
        list.sort((a, b) => DIFF_ORDER[a.difficulty] - DIFF_ORDER[b.difficulty]);
        break;
      case "difficulty-desc":
        list.sort((a, b) => DIFF_ORDER[b.difficulty] - DIFF_ORDER[a.difficulty]);
        break;
      case "progress":
        list.sort((a, b) => {
          const pa = a.questionCount ? a.solved / a.questionCount : 0;
          const pb = b.questionCount ? b.solved / b.questionCount : 0;
          return pb - pa;
        });
        break;
      default:
        list.sort((a, b) => a.title.localeCompare(b.title));
    }
    return list;
  }, [
    rows,
    activeCompany,
    diffFilter,
    questionFilter,
    statusFilter,
    sort,
    search,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / SHEETS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (safePage - 1) * SHEETS_PER_PAGE,
    safePage * SHEETS_PER_PAGE,
  );

  const hasActiveFilters =
    activeCompany ||
    diffFilter !== "all" ||
    questionFilter !== "all" ||
    statusFilter !== "all" ||
    search.trim();

  const clearAll = () => {
    setActiveCompany(null);
    setDiffFilter("all");
    setQuestionFilter("all");
    setStatusFilter("all");
    setSort("az");
    setSearch("");
    setPage(1);
  };

  const summary = useMemo(() => {
    const list = rows || [];
    const questions = list.reduce((sum, row) => sum + (row.questionCount || 0), 0);
    const solved = list.reduce((sum, row) => sum + (row.solved || 0), 0);
    const completed = list.filter((row) => statusOf(row) === "completed").length;
    return { questions, solved, completed };
  }, [rows]);

  if (loading) {
    return (
      <div className="app-page">
        <div className="app-empty">Loading company sheets…</div>
      </div>
    );
  }

  if (error || !rows) {
    return (
      <div className="app-page">
        <div className="app-empty">
          <strong>Couldn&apos;t load company sheets</strong>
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
          <span className="app-eyebrow">Placement prep</span>
          <h1 className="app-title">
            Company Sheets
            <span>Prepare for the companies you want to join.</span>
          </h1>
          <p className="app-sub">
            Pattern-based question sets modelled on real placement tests from
            top companies.
          </p>
        </div>
      </header>

      <section className="app-kpis" aria-label="Sheet summary">
        <div className="app-kpi">
          <span className="app-kpi__label">
            <BuildingIcon /> Sheets
          </span>
          <span className="app-kpi__value">{rows.length}</span>
          <span className="app-kpi__hint">{companies.length} companies</span>
        </div>
        <div className="app-kpi">
          <span className="app-kpi__label">
            <ClipboardCheckIcon /> Questions
          </span>
          <span className="app-kpi__value">{summary.questions}</span>
          <span className="app-kpi__hint">{summary.solved} solved</span>
        </div>
        <div className="app-kpi">
          <span className="app-kpi__label">
            <ChartIcon /> Progress
          </span>
          <span className="app-kpi__value">
            {summary.questions > 0
              ? Math.round((summary.solved / summary.questions) * 100)
              : 0}
            %
          </span>
          <span className="app-kpi__hint">{summary.completed} completed</span>
        </div>
      </section>

      <div className="app-chips" aria-label="Filter by company">
        <button
          type="button"
          onClick={() => {
            setActiveCompany(null);
            setPage(1);
          }}
          className={`app-chip${activeCompany === null ? " is-active" : ""}`}
        >
          All Companies
        </button>
        {companies.map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => {
              setActiveCompany(activeCompany === name ? null : name);
              setPage(1);
            }}
            className={`app-chip${activeCompany === name ? " is-active" : ""}`}
          >
            <BuildingIcon className="h-3 w-3" />
            {name}
          </button>
        ))}
      </div>

      <div className="app-toolbar">
        <div className="app-toolbar__group">
          <div className="app-search">
            <SearchIcon />
            <input
              type="text"
              placeholder="Search sheets…"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              className="app-input"
              aria-label="Search sheets"
            />
          </div>
          <select
            value={diffFilter}
            onChange={(event) => {
              setDiffFilter(event.target.value);
              setPage(1);
            }}
            className="app-select"
            aria-label="Filter by difficulty"
          >
            {DIFF_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <select
            value={questionFilter}
            onChange={(event) => {
              setQuestionFilter(event.target.value);
              setPage(1);
            }}
            className="app-select"
            aria-label="Filter by question count"
          >
            {QUESTION_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value);
              setPage(1);
            }}
            className="app-select"
            aria-label="Filter by status"
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value)}
            className="app-select"
            aria-label="Sort sheets"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                Sort: {option.label}
              </option>
            ))}
          </select>
        </div>
        {hasActiveFilters && (
          <button type="button" onClick={clearAll} className="app-link">
            Clear filters
          </button>
        )}
      </div>

      <section className="app-panel">
        <div className="app-panel__head">
          <h2 className="app-panel__title">Sheets</h2>
          <span className="app-panel__meta">
            {filtered.length} sheet{filtered.length === 1 ? "" : "s"}
          </span>
        </div>
        {filtered.length > 0 ? (
          <>
            <div className="app-scroll">
              <table className="app-table">
                <thead>
                  <tr>
                    <th>Sheet</th>
                    <th>Company</th>
                    <th>Difficulty</th>
                    <th>Questions</th>
                    <th>Time</th>
                    <th>Your progress</th>
                    <th aria-label="Action" />
                  </tr>
                </thead>
                <tbody>
                  {paginated.map((sheet) => {
                    const status = statusOf(sheet);
                    const completed = status === "completed";
                    const inProgress = status === "in-progress";
                    const pct = sheet.questionCount
                      ? Math.round((sheet.solved / sheet.questionCount) * 100)
                      : 0;
                    const label = DIFF_LABEL[sheet.difficulty] || sheet.difficulty;
                    return (
                      <tr key={sheet.id}>
                        <td>
                          <Link
                            href={`/sheets/${sheet.id}`}
                            className="flex items-center gap-2.5"
                          >
                            <span className="app-row__icon">
                              {sheet.companyName.charAt(0)}
                            </span>
                            <span className="flex min-w-0 flex-col gap-0.5">
                              <span className="app-table__primary truncate">
                                {sheet.title}
                              </span>
                              <span className="max-w-[34ch] truncate text-[10.5px] text-faint">
                                {sheet.description}
                              </span>
                            </span>
                          </Link>
                        </td>
                        <td>{sheet.companyName}</td>
                        <td>
                          <span className={`app-tag ${DIFF_TAG[sheet.difficulty] || ""}`}>
                            {label}
                          </span>
                        </td>
                        <td className="app-table__num">{sheet.questionCount}</td>
                        <td>
                          <span className="inline-flex items-center gap-1.5">
                            <ClockIcon className="h-3.5 w-3.5 text-faint" />
                            {sheet.estimatedTime}
                          </span>
                        </td>
                        <td>
                          <span className="app-bar min-w-[120px]">
                            <span className="app-bar__meta">
                              <span>
                                {sheet.solved}/{sheet.questionCount}
                              </span>
                              <strong>{pct}%</strong>
                            </span>
                            <span className="app-bar__track">
                              <i style={{ width: `${pct}%` }} />
                            </span>
                          </span>
                        </td>
                        <td>
                          <Link
                            href={`/sheets/${sheet.id}`}
                            className={`abtn abtn--sm${completed ? "" : " abtn--primary"}`}
                          >
                            {completed ? (
                              <RotateCcwIcon />
                            ) : (
                              <PlayIcon />
                            )}
                            {completed ? "Review" : inProgress ? "Continue" : "Start"}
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
                Showing {(safePage - 1) * SHEETS_PER_PAGE + 1}–
                {Math.min(safePage * SHEETS_PER_PAGE, filtered.length)} of{" "}
                {filtered.length} sheet{filtered.length === 1 ? "" : "s"}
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
            <strong>No sheets match your filters</strong>
            <span>Try another company, difficulty or status.</span>
            {hasActiveFilters && (
              <button type="button" onClick={clearAll} className="abtn abtn--sm mt-2">
                Clear all filters
              </button>
            )}
          </div>
        )}
      </section>

      <div className="app-flow">
        <span className="app-flow__item">
          <ArrowRightIcon /> Open a sheet to preview its structure and start a
          timed or untimed attempt.
        </span>
      </div>
    </div>
  );
}
