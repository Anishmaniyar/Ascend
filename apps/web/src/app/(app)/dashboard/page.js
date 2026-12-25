"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { ArrowRightIcon } from "@/components/ui/icons";
import PracticeHistoryList from "@/components/dashboard/PracticeHistoryList";
import RecommendedTopics from "@/components/dashboard/RecommendedTopics";
import { Rule, Section, SectionLink } from "@/components/layout/Editorial";
import {
  getProfile,
  getProfileStats,
  getContinueSession,
  getPracticeHistory,
  getRecommendations,
} from "@/lib/api/profile";

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [profile, stats, cont, history, recommendations] =
        await Promise.all([
          getProfile(),
          getProfileStats(),
          getContinueSession(),
          getPracticeHistory(),
          getRecommendations(),
        ]);
      setData({ profile, stats, cont, history, recommendations });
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
      <p className="py-16 text-center text-13 text-muted-foreground">
        Loading your dashboard…
      </p>
    );
  }

  if (error || !data) {
    return (
      <div className="py-16 text-center">
        <p className="text-13 text-muted-foreground">
          Didn&apos;t load your dashboard: {error}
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

  const { profile, stats, cont, history, recommendations } = data;

  const firstName = (profile.displayName || "").split(" ")[0];
  const solved = stats.questionsSolved;
  const accuracy = stats.accuracy;
  const totalSessions = stats.practiceSessions;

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

  const hour = new Date().getHours();
  const partOfDay = hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";

  return (
    <div className="ui-enter">
      {/* Greeting */}
      <section className="pb-10 pt-2 sm:pb-12">
        <h1 className="max-w-[22ch] font-sans text-[clamp(30px,3.6vw,44px)] font-medium leading-[1.08] tracking-[-0.03em] text-ink">
          Good {partOfDay}
          {firstName ? `, ${firstName}` : ""}.
          <span className="tone-line">Your prep, carried forward.</span>
        </h1>
        <div className="mt-7 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-[48ch] text-[14px] leading-[1.7] text-muted-foreground">
            You&apos;ve solved {solved} questions across {totalSessions}{" "}
            sessions.{" "}
            {cont
              ? "Pick up where you left off, or start a fresh set."
              : "Start a short set today and keep your streak alive."}
          </p>
          <Link
            href="/topics"
            className="btn-cta-primary shrink-0 self-start sm:self-auto"
          >
            Start practising
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <Rule />

      {/* Activity */}
      <Section title="Activity" note="Your practice so far.">
        <div className="grid grid-cols-2 gap-6 sm:max-w-[420px]">
          <div>
            <p className="font-sans text-[clamp(38px,4.2vw,52px)] font-medium leading-none tracking-[-0.03em] tabular-nums text-ink">
              {solved}
            </p>
            <p className="mt-2.5 text-[12px] text-muted-foreground">
              Questions solved
            </p>
          </div>
          <div className="border-l border-mist pl-6">
            <p className="font-sans text-[clamp(38px,4.2vw,52px)] font-medium leading-none tracking-[-0.03em] tabular-nums text-ink">
              {stats.currentStreak ?? 0}
            </p>
            <p className="mt-2.5 text-[12px] text-muted-foreground">Day streak</p>
          </div>
        </div>
        <p className="mt-6 text-[12px] text-muted-foreground">
          {accuracy}% accuracy · {totalSessions} sessions
        </p>
      </Section>

      <Rule />

      {/* Recommended */}
      <Section
        title="Recommended"
        note="Where to focus next, based on your accuracy."
        action={<SectionLink href="/topics">All topics</SectionLink>}
      >
        <RecommendedTopics topics={recommendations} />
      </Section>

      <Rule />

      {/* Recent sessions */}
      <Section
        title="Recent sessions"
        note="Pick up where you left off."
        action={<SectionLink href="/practice-history">View all</SectionLink>}
      >
        <PracticeHistoryList sessions={historyItems} />
      </Section>

      <Rule />
    </div>
  );
}
