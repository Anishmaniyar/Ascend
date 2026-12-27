"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRightIcon,
  BellIcon,
  CheckIcon,
  ClockIcon,
  ShuffleIcon,
  TrophyIcon,
  ZapIcon,
} from "@/components/ui/icons";
import {
  getContests,
  registerForContest,
  unregisterFromContest,
} from "@/lib/api/contests";
import { getLeaderboard } from "@/lib/api/leaderboard";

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

function timeUntil(dateStr, now) {
  const diff = new Date(dateStr) - now;
  if (diff <= 0) return null;
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

function initialsOf(name = "") {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

const TYPE_LABEL = { WEEKLY: "Weekly", COMPANY: "Company" };

export default function ContestsPage() {
  const router = useRouter();
  const [contests, setContests] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [historyTab, setHistoryTab] = useState("past");
  const [now, setNow] = useState(() => Date.now());

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [contestList, board] = await Promise.all([
        getContests(),
        getLeaderboard().catch(() => []),
      ]);
      setContests(contestList || []);
      setLeaderboard(Array.isArray(board) ? board : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  const toggleRegistration = async (contest) => {
    if (busyId) return;
    setBusyId(contest.id);
    try {
      if (contest.registered) {
        await unregisterFromContest(contest.id);
      } else {
        await registerForContest(contest.id);
      }
      setContests((previous) =>
        (previous || []).map((item) =>
          item.id === contest.id
            ? {
                ...item,
                registered: !item.registered,
                participants:
                  item.participants + (item.registered ? -1 : 1),
              }
            : item,
        ),
      );
    } catch {
      load();
    } finally {
      setBusyId(null);
    }
  };

  const list = contests || [];
  const upcoming = list.filter((contest) => contest.status !== "ended");
  const past = list.filter((contest) => contest.status === "ended");
  const mine = list.filter((contest) => contest.registered);
  const shown = historyTab === "past" ? past : mine;
  const podium = leaderboard.slice(0, 3);

  const shuffle = () => {
    if (shown.length === 0) return;
    const pick = shown[Math.floor(Math.random() * shown.length)];
    router.push(`/contests/${pick.id}`);
  };

  return (
    <div className="app-page ui-enter">
      <header className="app-head">
        <div className="app-head__copy">
          <span className="app-eyebrow">Compete</span>
          <h1 className="app-title">
            Contests<span>Compete with peers and improve your aptitude skills.</span>
          </h1>
          <p className="app-sub">
            Timed assessments that mirror real placement patterns. Register
            ahead, show up on time, and measure your pace against the field.
          </p>
        </div>
        <div className="app-actions">
          <button
            type="button"
            className="abtn abtn--sm"
            onClick={() => setRulesOpen((value) => !value)}
            aria-expanded={rulesOpen}
          >
            {rulesOpen ? "Hide rules" : "Contest rules"}
          </button>
        </div>
      </header>

      {rulesOpen && (
        <section className="app-callout">
          <h2 className="app-callout__title">Contest rules</h2>
          <div className="app-quiet grid gap-1">
            <p>· All contests are timed aptitude assessments.</p>
            <p>· Register before the start time to take part.</p>
            <p>· You cannot pause or restart a contest once started.</p>
            <p>· Rankings are decided by score, then by time taken.</p>
            <p>
              · Weekly contests cover all aptitude topics. Company contests
              focus on specific placement patterns.
            </p>
          </div>
        </section>
      )}

      {loading ? (
        <div className="app-empty">Loading contests…</div>
      ) : error ? (
        <div className="app-empty">
          <strong>Couldn&apos;t load contests</strong>
          <span>{error}</span>
          <button type="button" onClick={load} className="abtn abtn--sm mt-2">
            Try again
          </button>
        </div>
      ) : (
        <>
          {upcoming.length > 0 ? (
            <section className="contest-hero" aria-label="Upcoming contests">
              {upcoming.map((contest) => (
                <ContestHeroCard
                  key={contest.id}
                  contest={contest}
                  now={now}
                  busy={busyId === contest.id}
                  onToggle={() => toggleRegistration(contest)}
                />
              ))}
            </section>
          ) : (
            <div className="app-panel">
              <div className="app-empty">
                <strong>No upcoming contests</strong>
                <span>Check back soon for the next weekly or company contest.</span>
              </div>
            </div>
          )}

          <div className="contest-divider">
            <button
              type="button"
              onClick={() => setRulesOpen((value) => !value)}
            >
              <TrophyIcon /> {upcoming.length} upcoming · {past.length} completed ·
              all contests are free to enter
            </button>
          </div>

          <div className="contest-split">
            <section className="app-panel">
              <div className="app-panel__head">
                <h2 className="app-panel__title">Global Ranking</h2>
                <Link href="/leaderboard" className="app-link">
                  Full board <ArrowRightIcon />
                </Link>
              </div>
              {podium.length > 0 ? (
                <Podium entries={podium} />
              ) : (
                <div className="app-empty">
                  <span>Rankings will appear once contests are scored.</span>
                </div>
              )}
            </section>

            <section className="app-panel">
              <div className="app-panel__head">
                <h2 className="app-panel__title">Contests</h2>
                <span className="app-panel__meta">
                  {shown.length} contest{shown.length === 1 ? "" : "s"}
                </span>
              </div>
              <div className="app-panel__body">
                <div className="app-toolbar">
                  <div className="app-tabs" role="tablist" aria-label="Contest list">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={historyTab === "past"}
                      className={`app-tab${historyTab === "past" ? " is-active" : ""}`}
                      onClick={() => setHistoryTab("past")}
                    >
                      Past Contests ({past.length})
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={historyTab === "mine"}
                      className={`app-tab${historyTab === "mine" ? " is-active" : ""}`}
                      onClick={() => setHistoryTab("mine")}
                    >
                      My Contests ({mine.length})
                    </button>
                  </div>
                  <button
                    type="button"
                    className="contest-shuffle"
                    onClick={shuffle}
                    disabled={shown.length === 0}
                    aria-label="Open a random contest"
                    title="Open a random contest"
                  >
                    <ShuffleIcon />
                  </button>
                </div>
              </div>
              <div className="app-panel__body app-panel__body--flush">
                {shown.length > 0 ? (
                  <div className="app-list">
                    {shown.map((contest) => (
                      <ContestRow key={contest.id} contest={contest} />
                    ))}
                  </div>
                ) : (
                  <div className="app-empty">
                    <strong>
                      {historyTab === "past"
                        ? "No completed contests yet"
                        : "No contests joined yet"}
                    </strong>
                    <span>
                      {historyTab === "past"
                        ? "Your completed contests will appear here."
                        : "Register for an upcoming contest to see it here."}
                    </span>
                    {historyTab === "mine" && (
                      <button
                        type="button"
                        className="abtn abtn--primary abtn--sm mt-2"
                        onClick={() => setHistoryTab("past")}
                      >
                        Browse past contests
                      </button>
                    )}
                  </div>
                )}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}

function ContestHeroCard({ contest, now, busy, onToggle }) {
  const live = contest.status === "live";
  const countdown = live ? null : timeUntil(contest.startsAt, now);
  const typeLabel = TYPE_LABEL[contest.type] || contest.type;
  const Mark = contest.type === "WEEKLY" ? ZapIcon : TrophyIcon;

  return (
    <article className="contest-card">
      <div className="contest-banner">
        <Mark className="contest-banner__mark" />
        <span className="app-tag app-tag--outline">{typeLabel}</span>
        {live ? (
          <span className="contest-countdown contest-countdown--live">
            Live now
          </span>
        ) : (
          <span className="contest-countdown">
            <ClockIcon />
            {countdown ? `Starts in ${countdown}` : "Starting soon"}
          </span>
        )}
      </div>
      <div className="contest-card__bar">
        <div className="contest-card__copy">
          <h2 className="contest-card__title">{contest.title}</h2>
          <span className="contest-card__date">
            {formatDate(contest.startsAt)} · {formatTime(contest.startsAt)} ·{" "}
            {contest.durationMin}m · {contest.totalQuestions} questions
          </span>
        </div>
        {live ? (
          <Link
            href={`/contests/${contest.id}`}
            className="contest-round is-active"
            aria-label={`Open ${contest.title}`}
            title="Open contest"
          >
            <ArrowRightIcon />
          </Link>
        ) : (
          <button
            type="button"
            onClick={onToggle}
            disabled={busy}
            className={`contest-round${contest.registered ? " is-active" : ""}`}
            aria-label={
              contest.registered
                ? `Cancel registration for ${contest.title}`
                : `Register for ${contest.title}`
            }
            aria-pressed={contest.registered}
            title={contest.registered ? "Registered — click to cancel" : "Register"}
          >
            {contest.registered ? <CheckIcon /> : <BellIcon />}
          </button>
        )}
      </div>
    </article>
  );
}

function ContestRow({ contest }) {
  const live = contest.status === "live";
  return (
    <div className="app-row">
      <span className="contest-thumb">
        {contest.type === "WEEKLY" ? <ZapIcon /> : <TrophyIcon />}
      </span>
      <div className="app-row__main">
        <span className="app-row__title">{contest.title}</span>
        <span className="app-row__sub">
          {formatDate(live ? contest.startsAt : contest.endsAt)} ·{" "}
          {formatTime(contest.startsAt)} · {contest.participants} participants
        </span>
      </div>
      <span className="app-tag app-tag--outline">
        {contest.totalQuestions} Q
      </span>
      <Link
        href={`/contests/${contest.id}`}
        className={`abtn abtn--sm${live && contest.registered ? " abtn--primary" : ""}`}
      >
        {live ? (contest.registered ? "Enter" : "View") : "View"}
      </Link>
    </div>
  );
}

function Podium({ entries }) {
  const order = [entries[1], entries[0], entries[2]].filter(Boolean);
  return (
    <div className="podium">
      {order.map((entry) => (
        <div
          key={entry.userId || entry.rank}
          className={`podium__item${entry.rank === 1 ? " podium__item--1" : ""}`}
        >
          <span className="podium__avatar">{initialsOf(entry.name)}</span>
          <span className="podium__rank">#{entry.rank}</span>
          <span className="podium__name" title={entry.name}>
            {entry.name}
          </span>
          <span className="podium__score">{entry.score} pts</span>
        </div>
      ))}
    </div>
  );
}
