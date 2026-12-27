"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  ArrowRightIcon,
  TargetIcon,
  FlameIcon,
  LayersIcon,
  ClipboardCheckIcon,
  ClockIcon,
  TrendingUpIcon,
} from "@/components/ui/icons";
import {
  getProfile,
  getProfileStats,
  getProgress,
  getPracticeHistory,
  getRecommendations,
  getSkills,
} from "@/lib/api/profile";
import { formatMemberSince } from "@/lib/profileView";

const DIFFICULTY_LABEL = {
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
};

function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [profile, stats, progress, history, recommendations, skills] =
        await Promise.all([
          getProfile(),
          getProfileStats(),
          getProgress().catch(() => null),
          getPracticeHistory().catch(() => []),
          getRecommendations().catch(() => []),
          getSkills().catch(() => []),
        ]);
      setData({ profile, stats, progress, history, recommendations, skills });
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
        <div className="app-empty">Loading your dashboard…</div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="app-page">
        <div className="app-empty">
          <strong>Couldn&apos;t load your dashboard</strong>
          <span>{error}</span>
          <button type="button" onClick={load} className="abtn abtn--sm mt-2">
            Try again
          </button>
        </div>
      </div>
    );
  }

  const { profile, stats, progress, history, recommendations, skills } = data;
  const hour = new Date().getHours();
  const partOfDay = hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";
  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
  const firstName = (profile.displayName || profile.name || "").split(" ")[0];
  const accuracy = Number(stats.accuracy || 0);
  const solved = stats.questionsSolved ?? 0;
  const sessions = stats.practiceSessions ?? 0;
  const streak = stats.currentStreak ?? 0;
  const totalQuestions = progress?.radial?.questionsSolved?.total ?? 0;

  const difficulties = ["easy", "medium", "hard"].map((key) => {
    const item = progress?.difficulty?.[key] || {};
    const attempted = item.attempted ?? 0;
    const total = item.total ?? 0;
    const pct = Math.max(0, Math.min(100, Number(item.accuracy || 0)));
    return {
      key,
      label: DIFFICULTY_LABEL[key],
      pct,
      attempted,
      total,
      accuracy: Math.round(pct),
    };
  });

  return (
    <div className="app-page ui-enter">
      <header className="app-head">
        <div className="app-head__copy">
          <span className="app-eyebrow">{today}</span>
          <h1 className="app-title">
            Good {partOfDay}
            {firstName ? `, ${firstName}.` : "."}
            <span>Your prep, carried forward.</span>
          </h1>
          <p className="app-sub">
            You&apos;ve solved {solved} question{solved === 1 ? "" : "s"} across{" "}
            {sessions} session{sessions === 1 ? "" : "s"}. Pick up a topic or
            keep your streak going.
          </p>
        </div>
        <div className="app-actions">
          <Link href="/topics" className="abtn abtn--primary">
            Start practising
            <ArrowRightIcon />
          </Link>
        </div>
      </header>

      <section className="app-kpis" aria-label="Overview">
        <div className="app-kpi">
          <span className="app-kpi__label">
            <ClipboardCheckIcon />
            Questions solved
          </span>
          <span className="app-kpi__value">{solved}</span>
          <span className="app-kpi__hint">
            {totalQuestions ? `${totalQuestions} available` : "Across all topics"}
          </span>
        </div>
        <div className="app-kpi">
          <span className="app-kpi__label">
            <TargetIcon />
            Accuracy
          </span>
          <span className="app-kpi__value">{accuracy}%</span>
          <span className="app-kpi__hint">
            {stats.correctAnswers ?? 0} correct answers
          </span>
        </div>
        <div className="app-kpi">
          <span className="app-kpi__label">
            <LayersIcon />
            Sessions
          </span>
          <span className="app-kpi__value">{sessions}</span>
          <span className="app-kpi__hint">
            {stats.testsCompleted ?? 0} timed tests
          </span>
        </div>
        <div className="app-kpi">
          <span className="app-kpi__label">
            <FlameIcon />
            Day streak
          </span>
          <span className="app-kpi__value">{streak}</span>
          <span className="app-kpi__hint">
            Best {stats.longestStreak ?? 0} days
          </span>
        </div>
      </section>

      <section className="app-panel">
        <div className="app-panel__head">
          <h2 className="app-panel__title">Your profile</h2>
          <Link href="/profile" className="app-link">
            View profile <ArrowRightIcon />
          </Link>
        </div>
        <div className="app-identity">
          <span className="app-avatar app-avatar--xl">
            {(profile.initials || "?").toUpperCase()}
          </span>
          <div className="app-identity__main">
            <span className="app-identity__name">
              {profile.displayName || profile.name}
            </span>
            <span className="app-identity__meta">
              {profile.handle && <span>@{profile.handle}</span>}
              <span>{profile.email}</span>
              <span>
                Joined {formatMemberSince(profile.memberSince)}
                {profile.dailyQuestionGoal
                  ? ` · Goal ${profile.dailyQuestionGoal} questions/day`
                  : ""}
              </span>
            </span>
            {profile.bio && (
              <p className="app-identity__bio mt-1">{profile.bio}</p>
            )}
            {skills.length > 0 && (
              <div className="app-tags mt-2">
                {skills.slice(0, 4).map((skill) => (
                  <span key={skill.topic} className="app-tag app-tag--accent">
                    {skill.topic} · {Math.round(Number(skill.accuracy || 0))}%
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="app-grid app-grid--2">
        <section className="app-panel">
          <div className="app-panel__head">
            <h2 className="app-panel__title">Recommended next</h2>
            <Link href="/topics" className="app-link">
              All topics <ArrowRightIcon />
            </Link>
          </div>
          <div className="app-panel__body app-panel__body--flush">
            {recommendations.length > 0 ? (
              <div className="app-list">
                {recommendations.map((topic, index) => (
                  <Link
                    key={topic.topic || topic.id || index}
                    href="/topics"
                    className="app-row"
                  >
                    <span className="app-num">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="app-row__icon">
                      <LayersIcon />
                    </span>
                    <span className="app-row__main">
                      <span className="app-row__title">{topic.topic}</span>
                      <span className="app-row__sub">
                        {topic.reason || "Needs practice"} · {topic.solved ?? 0}{" "}
                        solved
                      </span>
                    </span>
                    <span className="app-tag app-tag--warning">
                      {topic.accuracy ?? 0}%
                    </span>
                    <ArrowRightIcon className="app-row__chevron" />
                  </Link>
                ))}
              </div>
            ) : (
              <div className="app-empty">
                Solve a few practice sets and your focus areas will show up
                here.
              </div>
            )}
          </div>
        </section>

        <section className="app-panel">
          <div className="app-panel__head">
            <h2 className="app-panel__title">Accuracy by difficulty</h2>
            <Link href="/progress" className="app-link">
              Progress <ArrowRightIcon />
            </Link>
          </div>
          <div className="app-panel__body">
            {difficulties.map((item) => (
              <div key={item.key} className="flex flex-col gap-1.5">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-[12px] font-medium text-ink">
                    {item.label}
                  </span>
                  <span className="text-[11px] tabular-nums text-muted">
                    {item.attempted}/{item.total} attempted · {item.accuracy}%
                  </span>
                </div>
                <div className="h-[5px] overflow-hidden rounded-full bg-surface">
                  <span
                    className="block h-full rounded-full bg-accent-strong"
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>
            ))}
            <p className="app-quiet pt-1">
              Overall accuracy is {accuracy}% across {stats.totalQuestionsAttempted ?? solved}{" "}
              attempted questions.
            </p>
          </div>
        </section>
      </div>

      <section className="app-panel">
        <div className="app-panel__head">
          <h2 className="app-panel__title">Recent sessions</h2>
          <Link href="/practice-history" className="app-link">
            View all <ArrowRightIcon />
          </Link>
        </div>
        <div className="app-panel__body app-panel__body--flush">
          {history.length > 0 ? (
            <div className="app-list">
              {history.slice(0, 5).map((session, index) => (
                <Link
                  key={session.sessionId || index}
                  href={`/practice-history/${session.sessionId}`}
                  className="app-row"
                >
                  <span className="app-num">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="app-row__icon">
                    {index % 2 === 0 ? <ClipboardCheckIcon /> : <ClockIcon />}
                  </span>
                  <span className="app-row__main">
                    <span className="app-row__title">{session.subtopic}</span>
                    <span className="app-row__sub">
                      {session.topic} · {session.mode}
                    </span>
                  </span>
                  <span className="app-row__side app-row__side--wide">
                    <span className="app-row__value">
                      {session.score}/{session.questionsAttempted} correct
                    </span>
                    <span>{formatDate(session.completedAt)}</span>
                  </span>
                  <span className="app-tag app-tag--positive">
                    {Math.round(Number(session.accuracy || 0))}%
                  </span>
                  <ArrowRightIcon className="app-row__chevron" />
                </Link>
              ))}
            </div>
          ) : (
            <div className="app-empty">
              <strong>No practice sessions yet</strong>
              <span>Pick a topic and start your first set.</span>
              <Link href="/topics" className="abtn abtn--primary abtn--sm mt-2">
                Browse topics <ArrowRightIcon />
              </Link>
            </div>
          )}
        </div>
      </section>

      <div className="app-flow">
        <span className="app-flow__item">
          <TrendingUpIcon /> {stats.xp ?? 0} XP earned
        </span>
        <span className="app-flow__item">
          <ClockIcon /> {progress?.time?.sessionsPerWeek ?? 0} sessions per week
        </span>
      </div>
    </div>
  );
}
