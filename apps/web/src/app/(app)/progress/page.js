"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  ArrowRightIcon,
  ChartIcon,
  ClipboardCheckIcon,
  ClockIcon,
  LayersIcon,
  TargetIcon,
  TrendingUpIcon,
} from "@/components/ui/icons";
import { getProgress } from "@/lib/api/profile";

function formatDurationMs(ms) {
  if (!ms || ms <= 0) return "0m";
  const totalMin = Math.round(ms / 60000);
  if (totalMin < 60) return `${totalMin}m`;
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export default function ProgressPage() {
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [trendMetric, setTrendMetric] = useState("accuracy");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setProgress(await getProgress());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <div className="app-page">
        <div className="app-empty">Loading progress…</div>
      </div>
    );
  }

  if (error || !progress) {
    return (
      <div className="app-page">
        <div className="app-empty">
          <strong>Couldn&apos;t load progress</strong>
          <span>{error}</span>
          <button type="button" onClick={load} className="abtn abtn--sm mt-2">
            Try again
          </button>
        </div>
      </div>
    );
  }

  const {
    radial,
    monthlyTrend,
    difficulty,
    topics,
    strengths,
    weaknesses,
    time,
  } = progress;

  const solvedInfo = radial?.questionsSolved || { solved: 0, total: 0 };
  const sessionsInfo = radial?.practiceSessions || { completed: 0, total: 0 };
  const accuracy = Math.round(Number(radial?.accuracy || 0));
  const solvedPct =
    solvedInfo.total > 0
      ? Math.round((solvedInfo.solved / solvedInfo.total) * 100)
      : 0;
  const startedTopics = (topics || []).filter(
    (topic) => topic.attempted > 0 || topic.solved > 0,
  );
  const trend = monthlyTrend || [];
  const trendValues = trend.map((month) => Number(month[trendMetric] || 0));
  const trendMax = trendMetric === "accuracy" ? 100 : Math.max(...trendValues, 1);

  const diffRows = [
    { key: "easy", label: "Easy" },
    { key: "medium", label: "Medium" },
    { key: "hard", label: "Hard" },
  ].map((item) => ({ ...item, ...(difficulty?.[item.key] || {}) }));

  return (
    <div className="app-page ui-enter">
      <header className="app-head">
        <div className="app-head__copy">
          <span className="app-eyebrow">Insights</span>
          <h1 className="app-title">
            Progress<span>See the curve, not just the score.</span>
          </h1>
          <p className="app-sub">
            Track your learning journey and see how your accuracy and coverage
            grow over time.
          </p>
        </div>
        <div className="app-actions">
          <Link href="/topics" className="abtn abtn--primary">
            Practice a topic <ArrowRightIcon />
          </Link>
        </div>
      </header>

      <section className="app-kpis" aria-label="Progress summary">
        <div className="app-kpi">
          <span className="app-kpi__label">
            <ClipboardCheckIcon /> Questions solved
          </span>
          <span className="app-kpi__value">{solvedInfo.solved}</span>
          <span className="app-kpi__hint">
            {solvedInfo.total} available
          </span>
        </div>
        <div className="app-kpi">
          <span className="app-kpi__label">
            <TargetIcon /> Overall accuracy
          </span>
          <span className="app-kpi__value">{accuracy}%</span>
          <span className="app-kpi__hint">Across attempted questions</span>
        </div>
        <div className="app-kpi">
          <span className="app-kpi__label">
            <LayersIcon /> Sessions
          </span>
          <span className="app-kpi__value">{sessionsInfo.completed}</span>
          <span className="app-kpi__hint">of {sessionsInfo.total} started</span>
        </div>
        <div className="app-kpi">
          <span className="app-kpi__label">
            <ClockIcon /> Practice time
          </span>
          <span className="app-kpi__value">
            {formatDurationMs(time?.totalPracticeTimeMs)}
          </span>
          <span className="app-kpi__hint">
            {time?.sessionsPerWeek ?? 0} sessions / week
          </span>
        </div>
      </section>

      <section className="app-panel">
        <div className="app-panel__head">
          <h2 className="app-panel__title">Performance trend</h2>
          <div className="app-chips" role="tablist" aria-label="Trend metric">
            {[
              { id: "accuracy", label: "Accuracy" },
              { id: "questionsSolved", label: "Questions solved" },
            ].map((metric) => (
              <button
                key={metric.id}
                type="button"
                role="tab"
                aria-selected={trendMetric === metric.id}
                className={`app-chip${trendMetric === metric.id ? " is-active" : ""}`}
                onClick={() => setTrendMetric(metric.id)}
              >
                {metric.label}
              </button>
            ))}
          </div>
        </div>
        <div className="app-panel__body">
          <div className="trend" role="img" aria-label="Monthly trend chart">
            {trend.map((month, index) => {
              const value = Number(month[trendMetric] || 0);
              const height =
                trendMax > 0 ? Math.max(0, Math.min(100, (value / trendMax) * 100)) : 0;
              const isCurrent = index === trend.length - 1;
              return (
                <div
                  key={month.month}
                  className={`trend__col${isCurrent ? " is-current" : ""}`}
                  title={`${month.label}: ${
                    trendMetric === "accuracy" ? `${Math.round(value)}%` : value
                  }`}
                >
                  <span className="trend__value">
                    {value > 0
                      ? trendMetric === "accuracy"
                        ? `${Math.round(value)}%`
                        : value
                      : ""}
                  </span>
                  <span className="trend__track">
                    <span
                      className="trend__bar"
                      style={{ height: `${height}%` }}
                    />
                  </span>
                  <span className="trend__label">{month.label}</span>
                </div>
              );
            })}
          </div>
        </div>
        <div className="app-panel__foot flex flex-wrap items-center justify-between gap-3">
          <span>
            {trend.length} month{trend.length === 1 ? "" : "s"} · last 6 months
          </span>
          <span>
            Avg. session{" "}
            {formatDurationMs(time?.avgSessionDurationMs)} ·{" "}
            {time?.sessionsPerWeek ?? 0} sessions / week
          </span>
        </div>
      </section>

      <div className="app-grid app-grid--2">
        <section className="app-panel">
          <div className="app-panel__head">
            <h2 className="app-panel__title">Accuracy by difficulty</h2>
            <span className="app-panel__meta">
              {Math.round(Number(difficulty?.overall || accuracy))}% overall
            </span>
          </div>
          <div className="app-panel__body">
            {diffRows.map((row) => (
              <div key={row.key} className="app-meter">
                <div className="app-meter__top">
                  <span className="app-meter__label">{row.label}</span>
                  <span className="app-meter__value">
                    {row.attempted || 0}/{row.total || 0} attempted ·{" "}
                    {row.attempted ? `${Math.round(Number(row.accuracy || 0))}%` : "—"}
                  </span>
                </div>
                <span className="app-bar__track">
                  <i
                    style={{
                      width: `${row.attempted ? Math.max(2, Math.min(100, Number(row.accuracy || 0))) : 0}%`,
                    }}
                  />
                </span>
              </div>
            ))}
            <p className="app-quiet">
              Difficulty accuracy is based on questions you have attempted.
            </p>
          </div>
        </section>

        <section className="app-panel">
          <div className="app-panel__head">
            <h2 className="app-panel__title">Topic coverage</h2>
            <span className="app-panel__meta">
              {startedTopics.length} of {(topics || []).length} started
            </span>
          </div>
          <div className="app-panel__body">
            <div className="app-meter">
              <div className="app-meter__top">
                <span className="app-meter__label">Syllabus covered</span>
                <span className="app-meter__value">{solvedPct}%</span>
              </div>
              <span className="app-bar__track">
                <i style={{ width: `${solvedPct}%` }} />
              </span>
            </div>
            <p className="app-quiet">
              You have solved {solvedInfo.solved} of {solvedInfo.total} available
              questions.
            </p>
            <div className="app-flow pt-1">
              <span className="app-flow__item">
                <TrendingUpIcon /> {startedTopics.length} active topic
                {startedTopics.length === 1 ? "" : "s"}
              </span>
              <span className="app-flow__item">
                <ChartIcon /> {accuracy}% accuracy
              </span>
            </div>
          </div>
        </section>
      </div>

      <div className="app-grid app-grid--2">
        <InsightPanel
          title="Top strengths"
          meta="Best accuracy"
          items={strengths || []}
          tone="positive"
          empty="Solve at least 3 questions in a subtopic to unlock strengths."
        />
        <InsightPanel
          title="Needs practice"
          meta="Lowest accuracy"
          items={weaknesses || []}
          tone="warning"
          empty="Solve at least 3 questions in a subtopic to unlock focus areas."
        />
      </div>

      <section className="app-panel">
        <div className="app-panel__head">
          <h2 className="app-panel__title">Progress by topic</h2>
          <span className="app-panel__meta">
            {startedTopics.length} started
          </span>
        </div>
        <div className="app-panel__body app-panel__body--flush">
          {startedTopics.length > 0 ? (
            <div className="app-list">
              {startedTopics.map((topic) => (
                <Link
                  key={topic.id}
                  href={`/topics/${topic.id}`}
                  className="app-row"
                >
                  <span className="app-row__icon">
                    <LayersIcon />
                  </span>
                  <span className="app-row__main">
                    <span className="app-row__title">{topic.name}</span>
                    <span className="app-row__sub">
                      {topic.attempted}/{topic.total} attempted ·{" "}
                      {topic.solved} solved
                    </span>
                  </span>
                  <span
                    className="app-bar"
                    aria-label={`${topic.progress}% complete`}
                  >
                    <span className="app-bar__meta">
                      <span>
                        {topic.solved}/{topic.total}
                      </span>
                      <strong>{topic.progress}%</strong>
                    </span>
                    <span className="app-bar__track">
                      <i
                        style={{
                          width: `${Math.max(0, Math.min(100, topic.progress || 0))}%`,
                        }}
                      />
                    </span>
                  </span>
                  <span className="app-tag app-tag--accent">
                    {Math.round(Number(topic.accuracy || 0))}%
                  </span>
                  <ArrowRightIcon className="app-row__chevron" />
                </Link>
              ))}
            </div>
          ) : (
            <div className="app-empty">
              <strong>No topics started yet</strong>
              <span>Practice a topic and your progress will show here.</span>
              <Link href="/topics" className="abtn abtn--primary abtn--sm mt-2">
                Browse topics <ArrowRightIcon />
              </Link>
            </div>
          )}
        </div>
        <div className="app-panel__foot flex flex-wrap items-center justify-between gap-3">
          <span>Only topics you have started are shown.</span>
          <Link href="/topics" className="app-link">
            All topics <ArrowRightIcon />
          </Link>
        </div>
      </section>
    </div>
  );
}

function InsightPanel({ title, meta, items, tone, empty }) {
  return (
    <section className="app-panel">
      <div className="app-panel__head">
        <h2 className="app-panel__title">{title}</h2>
        <span className="app-panel__meta">{meta}</span>
      </div>
      <div className="app-panel__body">
        {items.length > 0 ? (
          items.map((item) => (
            <div key={item.id || item.name} className="app-meter">
              <div className="app-meter__top">
                <span className="app-meter__label">{item.name}</span>
                <span className="app-meter__value">
                  {item.attempted} attempted ·{" "}
                  {Math.round(Number(item.accuracy || 0))}%
                </span>
              </div>
              <span className="app-bar__track">
                <i
                  className={tone === "warning" ? "is-warning" : ""}
                  style={{
                    width: `${Math.max(2, Math.min(100, Number(item.accuracy || 0)))}%`,
                  }}
                />
              </span>
            </div>
          ))
        ) : (
          <p className="app-quiet">{empty}</p>
        )}
      </div>
    </section>
  );
}
