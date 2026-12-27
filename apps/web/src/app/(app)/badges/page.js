"use client";

import { useEffect, useState, useCallback } from "react";
import {
  BrainIcon,
  ClipboardCheckIcon,
  CrownIcon,
  FlameIcon,
  FootprintIcon,
  LockIcon,
  TargetIcon,
  TrophyIcon,
  ZapIcon,
} from "@/components/ui/icons";
import { getBadges } from "@/lib/api/profile";
import { formatDate } from "@/lib/profileView";

const ICON_MAP = {
  FootprintIcon,
  TargetIcon,
  ZapIcon,
  BrainIcon,
  FlameIcon,
  TrophyIcon,
  ClipboardCheckIcon,
  CrownIcon,
};

export default function BadgesPage() {
  const [badges, setBadges] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const rows = await getBadges();
      setBadges(
        rows.map((badge) => ({
          id: badge.code,
          name: badge.name,
          description: badge.description,
          icon: badge.icon,
          earned: badge.earned,
          earnedAt: badge.earnedAt ? formatDate(badge.earnedAt) : null,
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

  if (loading) {
    return (
      <div className="app-page">
        <div className="app-empty">Loading badges…</div>
      </div>
    );
  }

  if (error || !badges) {
    return (
      <div className="app-page">
        <div className="app-empty">
          <strong>Couldn&apos;t load badges</strong>
          <span>{error}</span>
          <button type="button" onClick={load} className="abtn abtn--sm mt-2">
            Try again
          </button>
        </div>
      </div>
    );
  }

  const earned = badges.filter((badge) => badge.earned);
  const locked = badges.filter((badge) => !badge.earned);
  const completion = badges.length
    ? Math.round((earned.length / badges.length) * 100)
    : 0;

  return (
    <div className="app-page ui-enter">
      <header className="app-head">
        <div className="app-head__copy">
          <span className="app-eyebrow">Achievements</span>
          <h1 className="app-title">
            Badges<span>Milestones earned as you show up and improve.</span>
          </h1>
          <p className="app-sub">
            Every badge marks a real practice habit — consistency, accuracy,
            volume, or mastery.
          </p>
        </div>
      </header>

      <section className="app-kpis" aria-label="Badge summary">
        <div className="app-kpi">
          <span className="app-kpi__label">
            <TrophyIcon /> Earned
          </span>
          <span className="app-kpi__value">{earned.length}</span>
          <span className="app-kpi__hint">of {badges.length} badges</span>
        </div>
        <div className="app-kpi">
          <span className="app-kpi__label">
            <TargetIcon /> Completion
          </span>
          <span className="app-kpi__value">{completion}%</span>
          <span className="app-kpi__hint">Collection progress</span>
        </div>
        <div className="app-kpi">
          <span className="app-kpi__label">
            <LockIcon /> Locked
          </span>
          <span className="app-kpi__value">{locked.length}</span>
          <span className="app-kpi__hint">Still to unlock</span>
        </div>
      </section>

      {badges.length === 0 ? (
        <div className="app-panel">
          <div className="app-empty">
            <strong>No badges available yet</strong>
            <span>Keep practicing — achievements will appear as you progress.</span>
          </div>
        </div>
      ) : (
        <>
          {earned.length > 0 && (
            <section>
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="app-panel__title">Earned</h2>
                <span className="app-tag app-tag--positive">
                  {earned.length} unlocked
                </span>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {earned.map((badge) => (
                  <BadgeTile key={badge.id} badge={badge} />
                ))}
              </div>
            </section>
          )}

          {locked.length > 0 && (
            <section>
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="app-panel__title">Locked</h2>
                <span className="app-tag">{locked.length} to go</span>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {locked.map((badge) => (
                  <BadgeTile key={badge.id} badge={badge} />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}

function BadgeTile({ badge }) {
  const Icon = ICON_MAP[badge.icon] || TargetIcon;
  const { earned, earnedAt } = badge;

  return (
    <article
      className={`flex items-start gap-3 rounded-[14px] border border-line p-4 transition-colors ${
        earned ? "bg-paper" : "bg-ground"
      }`}
    >
      <span
        className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
          earned
            ? "bg-accent-soft text-accent-deep"
            : "bg-surface text-faint"
        }`}
      >
        <Icon className="h-5 w-5" />
        {!earned && (
          <LockIcon className="absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full bg-ground p-0.5 text-faint" />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3
            className={`font-sans text-[13px] font-medium ${
              earned ? "text-ink" : "text-muted"
            }`}
          >
            {badge.name}
          </h3>
          <span
            className={`app-tag ${earned ? "app-tag--positive" : ""}`}
          >
            {earned ? "Earned" : "Locked"}
          </span>
        </div>
        <p className="mt-1 text-[11.5px] leading-[1.55] text-muted">
          {badge.description}
        </p>
        {earned && earnedAt && (
          <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.06em] text-faint">
            {earnedAt}
          </p>
        )}
      </div>
    </article>
  );
}
