"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  ArrowRightIcon,
  AwardIcon,
  CalendarIcon,
  ChartIcon,
  ClipboardCheckIcon,
  ClockIcon,
  FlameIcon,
  FootprintIcon,
  LayersIcon,
  TargetIcon,
  TrophyIcon,
  ZapIcon,
} from "@/components/ui/icons";
import {
  getProfile,
  getProfileStats,
  getProgress,
  getPracticeHistory,
  getRecommendations,
  getBadges,
  getSkills,
} from "@/lib/api/profile";
import { formatDate, formatMemberSince } from "@/lib/profileView";

const BADGE_ICONS = {
  FootprintIcon,
  TargetIcon,
  ZapIcon,
  FlameIcon,
  ClipboardCheckIcon,
  TrophyIcon,
};

const DIFFICULTY = [
  { key: "easy", label: "Easy" },
  { key: "medium", label: "Medium" },
  { key: "hard", label: "Hard" },
];

function usableAvatar(url) {
  if (!url) return false;
  if (!/^https?:\/\//i.test(url)) return false;
  try {
    return new URL(url).hostname !== "dicebear.com";
  } catch {
    return false;
  }
}

export default function ProfilePage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [profile, stats, progress, history, recommendations, badges, skills] =
        await Promise.all([
          getProfile(),
          getProfileStats(),
          getProgress().catch(() => null),
          getPracticeHistory().catch(() => []),
          getRecommendations().catch(() => []),
          getBadges().catch(() => []),
          getSkills().catch(() => []),
        ]);
      setData({ profile, stats, progress, history, recommendations, badges, skills });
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
        <div className="app-empty">Loading your profile…</div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="app-page">
        <div className="app-empty">
          <strong>Couldn&apos;t load your profile</strong>
          <span>{error}</span>
          <button type="button" onClick={load} className="abtn abtn--sm mt-2">
            Try again
          </button>
        </div>
      </div>
    );
  }

  const { profile, stats, progress, history, recommendations, badges, skills } = data;
  const solved = stats.questionsSolved ?? 0;
  const attempted = stats.totalQuestionsAttempted ?? solved;
  const accuracy = Math.round(Number(stats.accuracy || 0));
  const sessions = stats.practiceSessions ?? 0;
  const streak = stats.currentStreak ?? 0;
  const showImage = usableAvatar(profile.avatarUrl);
  const difficulties = DIFFICULTY.map((item) => {
    const row = stats.byDifficulty?.[item.key] || {};
    const total = row.total ?? 0;
    const done = row.attempted ?? 0;
    const acc = Math.round(Number(row.accuracy ?? (done ? (row.correct / done) * 100 : 0)));
    return {
      ...item,
      attempted: done,
      total,
      accuracy: acc,
      percent: total > 0 ? Math.round((Math.min(done, total) / total) * 100) : 0,
    };
  });
  const earnedCount = badges.filter((badge) => badge.earned).length;
  const startedTopics = (progress?.topics || []).filter((topic) => topic.attempted > 0);

  return (
    <div className="app-page ui-enter">
      <header className="app-head">
        <div className="app-head__copy">
          <span className="app-eyebrow">Profile</span>
          <h1 className="app-title">
            {profile.displayName || profile.name}
            <span>Your practice story in one place.</span>
          </h1>
          <p className="app-sub">
            Solve history, accuracy, skills and achievements, all built from
            your real practice sessions.
          </p>
        </div>
        <div className="app-actions">
          <Link href="/settings" className="abtn abtn--sm">
            Edit settings
          </Link>
        </div>
      </header>

      <section className="app-panel">
        <div className="app-identity">
          {showImage ? (
            <img
              src={profile.avatarUrl}
              alt={profile.displayName || profile.name}
              className="app-avatar app-avatar--xl shrink-0 rounded-[18px] object-cover"
            />
          ) : (
            <span className="app-avatar app-avatar--xl">
              {(profile.initials || "?").toUpperCase()}
            </span>
          )}
          <div className="app-identity__main">
            <span className="app-identity__name">
              {profile.displayName || profile.name}
            </span>
            <span className="app-identity__meta">
              {profile.handle && <span>@{profile.handle}</span>}
              <span>
                <CalendarIcon /> Joined {formatMemberSince(profile.memberSince)}
              </span>
              <span>
                <TargetIcon /> Daily goal {profile.dailyQuestionGoal ?? 0} questions
              </span>
              {profile.location && <span>{profile.location}</span>}
            </span>
            {profile.bio && (
              <p className="app-identity__bio mt-1">{profile.bio}</p>
            )}
            {(profile.targetCompanies || []).length > 0 && (
              <div className="app-tags mt-1.5">
                {profile.targetCompanies.map((company) => (
                  <span key={company} className="app-tag app-tag--outline">
                    {company}
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="app-identity__meta">
            <span>{profile.email}</span>
          </div>
        </div>
      </section>

      <section className="app-kpis" aria-label="Profile summary">
        <div className="app-kpi">
          <span className="app-kpi__label">
            <ClipboardCheckIcon /> Questions solved
          </span>
          <span className="app-kpi__value">{solved}</span>
          <span className="app-kpi__hint">{attempted} attempted</span>
        </div>
        <div className="app-kpi">
          <span className="app-kpi__label">
            <TargetIcon /> Accuracy
          </span>
          <span className="app-kpi__value">{accuracy}%</span>
          <span className="app-kpi__hint">
            {stats.correctAnswers ?? 0} correct answers
          </span>
        </div>
        <div className="app-kpi">
          <span className="app-kpi__label">
            <LayersIcon /> Sessions
          </span>
          <span className="app-kpi__value">{sessions}</span>
          <span className="app-kpi__hint">
            {stats.testsCompleted ?? 0} timed tests
          </span>
        </div>
        <div className="app-kpi">
          <span className="app-kpi__label">
            <FlameIcon /> Day streak
          </span>
          <span className="app-kpi__value">{streak}</span>
          <span className="app-kpi__hint">
            Best {stats.longestStreak ?? 0} days
          </span>
        </div>
      </section>

      <div className="app-grid app-grid--wide">
        <section className="app-panel">
          <div className="app-panel__head">
            <h2 className="app-panel__title">Skills</h2>
            <span className="app-panel__meta">
              {skills.length} skill{skills.length === 1 ? "" : "s"}
            </span>
          </div>
          <div className="app-panel__body">
            {skills.length > 0 ? (
              skills.map((skill) => (
                <div key={skill.topic} className="app-skill">
                  <div className="app-skill__top">
                    <span className="app-skill__name">{skill.topic}</span>
                    <span className="app-skill__meta">
                      {skill.solved} solved · {Math.round(Number(skill.accuracy || 0))}%
                    </span>
                  </div>
                  <span className="app-bar__track">
                    <i
                      style={{
                        width: `${Math.max(4, Math.min(100, Number(skill.accuracy || 0)))}%`,
                      }}
                    />
                  </span>
                </div>
              ))
            ) : (
              <p className="app-quiet">
                Practice a topic to build your skill profile.
              </p>
            )}
          </div>
          <div className="app-panel__foot flex items-center justify-between gap-3">
            <span>
              {startedTopics.length} topic{startedTopics.length === 1 ? "" : "s"}{" "}
              started
            </span>
            <Link href="/progress" className="app-link">
              Full progress <ArrowRightIcon />
            </Link>
          </div>
        </section>

        <section className="app-panel">
          <div className="app-panel__head">
            <h2 className="app-panel__title">Achievements</h2>
            <span className="app-panel__meta">
              {earnedCount} of {badges.length} earned
            </span>
          </div>
          <div className="app-panel__body">
            {badges.length > 0 ? (
              <div className="app-badge-grid">
                {badges.map((badge) => {
                  const Icon = BADGE_ICONS[badge.icon] || AwardIcon;
                  return (
                    <div
                      key={badge.code}
                      className={`app-badge${badge.earned ? " is-earned" : ""}`}
                      title={badge.description}
                    >
                      <span className="app-badge__icon">
                        <Icon />
                      </span>
                      <span className="app-badge__name">{badge.name}</span>
                      <span className="app-badge__desc">
                        {badge.earned ? "Earned" : badge.description}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="app-quiet">No badges available yet.</p>
            )}
          </div>
        </section>
      </div>

      <div className="app-grid app-grid--2">
        <section className="app-panel">
          <div className="app-panel__head">
            <h2 className="app-panel__title">Accuracy by difficulty</h2>
            <span className="app-panel__meta">
              {stats.xp ?? 0} XP earned
            </span>
          </div>
          <div className="app-panel__body">
            {difficulties.map((item) => (
              <div key={item.key} className="app-meter">
                <div className="app-meter__top">
                  <span className="app-meter__label">{item.label}</span>
                  <span className="app-meter__value">
                    {item.attempted}/{item.total} attempted ·{" "}
                    {item.attempted ? `${item.accuracy}%` : "—"}
                  </span>
                </div>
                <span className="app-bar__track">
                  <i
                    style={{
                      width: `${item.attempted ? Math.max(2, item.accuracy) : 0}%`,
                    }}
                  />
                </span>
              </div>
            ))}
            <p className="app-quiet">
              Overall accuracy is {accuracy}% across {attempted} attempted
              questions.
            </p>
          </div>
        </section>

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
                    key={topic.topic || index}
                    href="/topics"
                    className="app-row"
                  >
                    <span className="app-num">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="app-row__icon">
                      <ChartIcon />
                    </span>
                    <span className="app-row__main">
                      <span className="app-row__title">{topic.topic}</span>
                      <span className="app-row__sub">
                        {topic.reason || "Needs practice"} · {topic.solved ?? 0}{" "}
                        solved
                      </span>
                    </span>
                    <span className="app-tag app-tag--warning">
                      {Math.round(Number(topic.accuracy || 0))}%
                    </span>
                    <ArrowRightIcon className="app-row__chevron" />
                  </Link>
                ))}
              </div>
            ) : (
              <div className="app-empty">
                Solve a few sets and focus areas will show up here.
              </div>
            )}
          </div>
        </section>
      </div>

      <section className="app-panel">
        <div className="app-panel__head">
          <h2 className="app-panel__title">Recent practice</h2>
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
                  <span className="app-row__icon">
                    {session.mode === "TEST" ? <ClockIcon /> : <ClipboardCheckIcon />}
                  </span>
                  <span className="app-row__main">
                    <span className="app-row__title">{session.subtopic}</span>
                    <span className="app-row__sub">
                      {session.topic} · {session.mode} ·{" "}
                      {formatDate(session.completedAt)}
                    </span>
                  </span>
                  <span className="app-row__side app-row__side--wide">
                    <span className="app-row__value">
                      {session.score}/{session.questionsAttempted} correct
                    </span>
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
    </div>
  );
}
