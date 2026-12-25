"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  ArrowRightIcon,
  LockIcon,
  FootprintIcon,
  TargetIcon,
  ZapIcon,
  BrainIcon,
  FlameIcon,
  TrophyIcon,
  ClipboardCheckIcon,
  CrownIcon,
} from "@/components/ui/icons";
import ContinueCard from "@/components/dashboard/ContinueCard";
import PracticeHistoryList from "@/components/dashboard/PracticeHistoryList";
import RecommendedTopics from "@/components/dashboard/RecommendedTopics";
import Heatmap from "@/components/charts/Heatmap";
import {
  getProfile,
  getProfileStats,
  getContinueSession,
  getPracticeHistory,
  getHeatmap,
  getSkills,
  getRecommendations,
  getBadges,
} from "@/lib/api/profile";
import { safePct, toSidebarUser, daysToWeeks } from "@/lib/profileView";

const BADGE_ICON_MAP = {
  FootprintIcon,
  TargetIcon,
  ZapIcon,
  BrainIcon,
  FlameIcon,
  TrophyIcon,
  ClipboardCheckIcon,
  CrownIcon,
};

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [
        profile,
        stats,
        cont,
        history,
        heatmap,
        skills,
        recommendations,
        badges,
      ] = await Promise.all([
        getProfile(),
        getProfileStats(),
        getContinueSession(),
        getPracticeHistory(),
        getHeatmap(),
        getSkills(),
        getRecommendations(),
        getBadges(),
      ]);
      setData({
        profile,
        stats,
        cont,
        history,
        heatmap,
        skills,
        recommendations,
        badges,
      });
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
      <div className="page-wrapper ui-enter">
        <p className="text-13 text-slate">Loading your dashboard…</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="page-wrapper ui-enter">
        <div className="rounded-xl border border-mist bg-surface p-6 text-13 text-slate">
          <p>Couldn't load your dashboard: {error}</p>
          <button
            type="button"
            onClick={load}
            className="mt-3 font-sans text-ink underline underline-offset-2 hover:text-ink"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  const { profile, stats, cont, history, heatmap, skills, recommendations, badges } = data;

  const initials = (profile.displayName || "")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2) || "?";

  const firstName = (profile.displayName || "").split(" ")[0];
  const solved = stats.questionsSolved;
  const accuracy = stats.accuracy;
  const correct = Math.round((accuracy / 100) * solved);
  const totalSessions = stats.practiceSessions;
  const practiceCount = stats.byMode?.practice ?? totalSessions;
  const testCount = stats.byMode?.test ?? 0;
  const diff = stats.byDifficulty || {};
  const easy = diff.easy || { attempted: 0, total: 0 };
  const medium = diff.medium || { attempted: 0, total: 0 };
  const hard = diff.hard || { attempted: 0, total: 0 };

  const weeks = daysToWeeks(heatmap.days || []);
  const heatStats = {
    questionsSolved: solved,
    totalActiveDays: heatmap.totalActiveDays,
    maxStreak: heatmap.maxStreak,
    currentStreak: stats.currentStreak,
  };

  const historyItems = history.slice(0, 5).map((h) => ({
    id: h.sessionId,
    subtopic: h.subtopic,
    topic: h.topic,
    mode: h.mode,
    score: h.score,
    total: h.questionsAttempted,
    accuracy: h.accuracy,
    date: h.completedAt,
  }));

  const orderedBadges = [...(badges || [])].sort(
    (a, b) => Number(b.earned) - Number(a.earned),
  );
  const earnedCount = orderedBadges.filter((b) => b.earned).length;

  return (
    <div className="page-wrapper">
      {/* 1. Profile header */}
      <div className="frame-marks mb-10">
        <div className="flex items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            {profile.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt={profile.displayName}
                className="h-14 w-14 shrink-0 rounded-xl object-cover border border-mist"
              />
            ) : (
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-ink text-white font-sans text-2xl font-semibold">
                {profile.initials || initials}
              </span>
            )}
            <div className="min-w-0">
              <h1 className="font-sans text-[24px] font-semibold tracking-[-0.02em] text-ink leading-tight">
                {profile.displayName}
              </h1>
              <p className="text-[12px] text-muted-foreground">
                @{profile.handle || "user"} · Member since{" "}
                {new Date(profile.createdAt).toLocaleDateString("en-US", {
                  month: "short",
                  year: "numeric",
                })}
              </p>
            </div>
          </div>
          <Link
            href="/settings"
            className="btn-cta-outline shrink-0"
          >
            Edit Profile <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* 2. Greeting + Continue practicing */}
      <div className="frame-marks mb-10">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="tone-heading">Good {firstName ? firstName + "," : ""} {new Date().getHours() < 12 ? "morning" : new Date().getHours() < 18 ? "afternoon" : "evening"}</p>
            <p className="tone-muted">Ready to continue your preparation?</p>
          </div>
          {cont ? (
            <Link
              href="/topics"
              className="btn-cta-primary shrink-0"
            >
              Continue practicing <ArrowRightIcon className="h-4 w-4" />
            </Link>
          ) : (
            <Link
              href="/topics"
              className="btn-cta-primary shrink-0"
            >
              Start practicing <ArrowRightIcon className="h-4 w-4" />
            </Link>
          )}
        </div>
      </div>

      {/* 3. Stats strip */}
      <div className="frame-marks mb-10">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <StatTile label="Solved" value={solved} subtext="questions" />
          <StatTile label="Accuracy" value={accuracy + "%"} subtext="overall" />
          <StatTile label="Sessions" value={totalSessions} subtext="total" />
          <StatTile label="Streak" value={(stats.currentStreak ?? 0) + " days"} subtext="current" />
        </div>
      </div>

      {/* 4. Activity Heatmap */}
      <div className="frame-marks mb-10 border-b border-mist pb-8 last:border-b-0">
        <div className="section-row">
          <div>
            <h2 className="tone-heading">Activity</h2>
            <p className="tone-muted">Your practice activity over the past year</p>
          </div>
        </div>
        <div className="mt-6">
          <Heatmap weeks={weeks} stats={heatStats} />
        </div>
      </div>

      {/* 5. Recommended topics */}
      <div className="frame-marks mb-10 border-b border-mist pb-8 last:border-b-0">
        <div className="section-row">
          <div>
            <h2 className="tone-heading">Recommended for you</h2>
            <p className="tone-muted">Based on your accuracy</p>
          </div>
        </div>
        <div className="mt-6">
          <RecommendedTopics topics={recommendations} />
        </div>
      </div>

      {/* 6. Recent history */}
      <div className="frame-marks mb-10 border-b border-mist pb-8 last:border-b-0">
        <div className="section-row">
          <div>
            <h2 className="tone-heading">Practice history</h2>
            <p className="tone-muted">Your recent sessions</p>
          </div>
          <Link href="/practice-history" className="text-[12px] text-muted-foreground hover:text-ink underline underline-offset-2">
            View all
          </Link>
        </div>
        <div className="mt-6">
          <PracticeHistoryList sessions={historyItems} />
        </div>
      </div>

      {/* 7. Badges */}
      <div className="frame-marks mb-10 border-b border-mist pb-8 last:border-b-0">
        <div className="section-row">
          <div>
            <h2 className="tone-heading">Badges</h2>
            <p className="tone-muted">{earnedCount} earned</p>
          </div>
          <Link href="/badges" className="text-[12px] text-muted-foreground hover:text-ink underline underline-offset-2">
            View all
          </Link>
        </div>
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
          {orderedBadges.slice(0, 6).map((badge) => {
            const Icon = BADGE_ICON_MAP[badge.icon] ?? TargetIcon;
            return (
              <div
                key={badge.code}
                className={`flex flex-col items-center rounded-xl p-4 text-center transition-colors ${
                  badge.earned
                    ? "bg-surface border border-mist"
                    : "bg-surface-soft border border-mist opacity-60"
                }`}
              >
                <div className={`flex h-12 w-12 items-center justify-center rounded-full mb-3 ${
                  badge.earned ? "bg-mist text-ink" : "bg-mist text-muted-foreground"
                }`}>
                  {badge.earned ? (
                    <Icon className="h-6 w-6" />
                  ) : (
                    <>
                      <Icon className="h-6 w-6" />
                      <LockIcon className="absolute -bottom-1 -right-1 h-3 w-3 text-muted-foreground" />
                    </>
                  )}
                </div>
                <p className="font-sans text-[13px] font-medium text-ink truncate w-20">
                  {badge.name}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {badge.earned ? "Earned" : "Locked"}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* 8. Skills */}
      <div className="frame-marks last:border-b-0">
        <div className="section-row">
          <div>
            <h2 className="tone-heading">Skills</h2>
            <p className="tone-muted">Your strengths by level</p>
          </div>
        </div>
        <div className="mt-6 space-y-4">
          {skills.length === 0 ? (
            <p className="text-13 text-slate">
              No skills yet — solve questions and they&apos;ll show up here.
            </p>
          ) : (
            <>
              <SkillGroup label="Advanced" skills={skills.filter((s) => s.level === "advanced")} />
              <SkillGroup label="Intermediate" skills={skills.filter((s) => s.level === "intermediate")} />
              <SkillGroup label="Fundamental" skills={skills.filter((s) => s.level === "fundamental")} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function StatTile({ label, value, subtext }) {
  return (
    <div className="rounded-xl border border-mist bg-surface p-5">
      <p className="text-[10px] uppercase tracking-[0.1em] text-faint">{subtext}</p>
      <p className="mt-1 font-sans text-[20px] font-semibold tracking-[-0.02em] text-ink">
        {value}
      </p>
      <p className="mt-1 text-[12px] text-muted-foreground">{label}</p>
    </div>
  );
}

function SkillGroup({ label, skills }) {
  const colorMap = {
    advanced: "text-ink",
    intermediate: "text-muted-foreground",
    fundamental: "text-faint",
  };
  const color = colorMap[label.toLowerCase()] || "text-faint";
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <span className="h-1.5 w-1.5 rounded-full bg-mist" />
        <p className={`font-sans text-[12px] font-semibold tracking-[-0.02em] uppercase ${color}`}>
          {label}
        </p>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {skills.slice(0, 6).map((skill) => (
          <span
            key={skill.name}
            className="inline-flex items-center gap-1 rounded-lg border border-mist bg-surface px-3 py-1 font-sans text-[12px] text-ink"
          >
            {skill.name}
            <span className="text-muted-foreground">×{skill.solved}</span>
          </span>
        ))}
        {skills.length > 6 && (
          <span className="text-[11px] text-muted-foreground">
            +{skills.length - 6} more
          </span>
        )}
      </div>
    </div>
  );
}
