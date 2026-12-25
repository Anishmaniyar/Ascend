"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { ArrowRightIcon } from "@/components/ui/icons";
import RingProgress from "@/components/charts/RingProgress";
import MonoRoundedStreamChart from "@/components/charts/MonoRoundedStreamChart";
import { getProgress } from "@/lib/api/profile";
import { Rule } from "@/components/layout/Editorial";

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
    return <p className="py-16 text-center text-13 text-muted-foreground">Loading progress…</p>;
  }

  if (error || !progress) {
    return (
      <div className="py-16 text-center">
        <p className="text-13 text-muted-foreground">
          Couldn&apos;t load progress: {error}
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

  const { radial, monthlyTrend, difficulty, topics, subtopics, strengths, weaknesses, time } = progress;
  const solvedPct =
    radial.questionsSolved.total > 0
      ? (radial.questionsSolved.solved / radial.questionsSolved.total) * 100
      : 0;
  const sessionPct =
    radial.practiceSessions.total > 0
      ? (radial.practiceSessions.completed / radial.practiceSessions.total) * 100
      : 0;
  const trend = monthlyTrend.map((m) => ({ ...m, month: m.label }));
  const practiced = subtopics.filter((s) => s.attempted > 0);

  return (
    <div className="ui-enter">
      {/* Header */}
      <header className="pb-9 pt-2">
        <p className="text-[11px] uppercase tracking-[0.14em] text-faint">
          Insights
        </p>
        <h1 className="mt-3 max-w-[24ch] font-sans text-[clamp(30px,3.6vw,44px)] font-medium leading-[1.08] tracking-[-0.03em] text-ink">
          Progress
          <span className="tone-line">See the curve, not just the score.</span>
        </h1>
        <p className="mt-5 max-w-[52ch] text-[14px] leading-[1.7] text-muted-foreground">
          Track your learning journey and improvement over time.
        </p>
      </header>

      <Rule />

      {/* Overview rings */}
      <div className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-3">
        <OverviewRing
          value={solvedPct}
          center={
            <>
              <span className="font-sans text-[20px] font-semibold leading-none tracking-[-0.02em] text-ink">
                {radial.questionsSolved.solved}
              </span>
              <span className="mt-1 text-[11px] tabular-nums text-muted-foreground">
                / {radial.questionsSolved.total}
              </span>
            </>
          }
          label="Questions solved"
          note={`${radial.questionsSolved.solved} of ${radial.questionsSolved.total} available`}
        />
        <OverviewRing
          value={radial.accuracy}
          center={
            <span className="font-sans text-[20px] font-semibold leading-none tracking-[-0.02em] text-ink">
              {radial.accuracy}%
            </span>
          }
          label="Overall accuracy"
          note="Based on completed outcomes"
        />
        <OverviewRing
          value={sessionPct}
          center={
            <>
              <span className="font-sans text-[20px] font-semibold leading-none tracking-[-0.02em] text-ink">
                {radial.practiceSessions.completed}
              </span>
              <span className="mt-1 text-[11px] tabular-nums text-muted-foreground">
                / {radial.practiceSessions.total}
              </span>
            </>
          }
          label="Practice sessions"
          note="Completed out of started"
        />
      </div>

      {/* Practice overview */}
      <div className="mt-10 grid grid-cols-1 gap-6 border-y border-mist py-6 sm:grid-cols-3">
        <InlineStat value={formatDurationMs(time.totalPracticeTimeMs)} label="Total practice time" />
        <InlineStat value={formatDurationMs(time.avgSessionDurationMs)} label="Avg. session length" />
        <InlineStat value={`${time.sessionsPerWeek} / week`} label="Practice frequency" />
      </div>

      {/* Performance trend */}
      <section className="mt-12">
        <SectionHead title="Performance trend" note="Monthly accuracy and questions solved" />
        <div className="mt-5 flex justify-center">
          <div className="flex items-center rounded-full border border-mist bg-surface p-1">
            {[
              { id: "accuracy", label: "Accuracy" },
              { id: "questionsSolved", label: "Questions solved" },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setTrendMetric(m.id)}
                className={`rounded-full px-3.5 py-1.5 text-[12px] transition-colors ${
                  trendMetric === m.id
                    ? "bg-ink font-medium text-white"
                    : "text-muted-foreground hover:text-ink"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-6">
          <PerformanceChart data={trend} metric={trendMetric} />
        </div>
      </section>

      {/* Accuracy by difficulty */}
      <section className="mt-12 border-t border-mist pt-10">
        <SectionHead title="Accuracy by difficulty" note="How you perform across difficulty levels" />
        <div className="mt-8 flex flex-col items-center gap-8 sm:flex-row sm:items-center sm:justify-center sm:gap-12">
          <RingProgress value={difficulty.overall} size={120} strokeWidth={7}>
            <div className="flex flex-col items-center">
              <span className="font-sans text-[18px] font-semibold leading-none tracking-[-0.02em] text-ink">
                {difficulty.overall}%
              </span>
              <span className="mt-1 text-[10px] uppercase tracking-[0.08em] text-muted-foreground">
                Overall
              </span>
            </div>
          </RingProgress>

          <div className="w-full max-w-[340px] space-y-5">
            <DifficultyRow
              label="Easy"
              accuracy={difficulty.easy.accuracy}
              attempted={difficulty.easy.attempted}
              total={difficulty.easy.total}
              color="bg-[#5f8b66]"
            />
            <DifficultyRow
              label="Medium"
              accuracy={difficulty.medium.accuracy}
              attempted={difficulty.medium.attempted}
              total={difficulty.medium.total}
              color="bg-[#a97d3c]"
            />
            <DifficultyRow
              label="Hard"
              accuracy={difficulty.hard.accuracy}
              attempted={difficulty.hard.attempted}
              total={difficulty.hard.total}
              color="bg-[#b34048]"
            />
          </div>
        </div>
      </section>

      {/* Progress by topic */}
      <section className="mt-12 border-t border-mist pt-10">
        <SectionHead title="Progress by topic" note="Solved questions across each topic" />

        {topics.length > 0 ? (
          <>
            <div className="mt-6 grid grid-cols-[1fr_60px_70px] gap-3 border-b border-mist pb-2 text-[10px] uppercase tracking-[0.08em] text-faint sm:grid-cols-[1fr_140px_70px_80px]">
              <span>Topic</span>
              <span className="hidden sm:block">Progress</span>
              <span className="text-right">Accuracy</span>
              <span className="text-right">Solved</span>
            </div>
            <div className="divide-y divide-mist">
              {topics.map((topic) => (
                <Link
                  key={topic.id}
                  href={`/topics/${topic.id}`}
                  className="group grid grid-cols-[1fr_60px_70px] items-center gap-3 px-1 py-3.5 transition-colors hover:bg-surface-soft/50 sm:grid-cols-[1fr_140px_70px_80px]"
                >
                  <span className="truncate text-[13px] font-medium text-ink">
                    {topic.name}
                  </span>
                  <div className="hidden items-center gap-2 sm:flex">
                    <div className="h-[3px] w-full overflow-hidden rounded-full bg-surface-soft">
                      <div
                        className="h-full rounded-full bg-ink"
                        style={{ width: `${topic.progress}%` }}
                      />
                    </div>
                    <span className="w-8 shrink-0 text-right text-[11px] tabular-nums text-muted-foreground">
                      {topic.progress}%
                    </span>
                  </div>
                  <span className="text-right text-[12px] tabular-nums text-muted-foreground">
                    {topic.accuracy}%
                  </span>
                  <span className="flex items-center justify-end gap-1.5 text-right text-[12px] tabular-nums text-muted-foreground">
                    {topic.solved}/{topic.total}
                    <ArrowRightIcon className="h-3 w-3 text-faint opacity-0 transition-opacity group-hover:opacity-100" />
                  </span>
                </Link>
              ))}
            </div>
          </>
        ) : (
          <p className="mt-6 text-13 text-muted-foreground">
            No curriculum yet — practice topics will appear here once available.
          </p>
        )}

        <div className="mt-5 flex justify-center">
          <Link
            href="/topics"
            className="inline-flex items-center gap-1 text-[12px] text-muted-foreground transition-colors hover:text-ink"
          >
            View all topics
            <ArrowRightIcon className="h-3 w-3" />
          </Link>
        </div>
      </section>

      {/* Strengths & weaknesses */}
      <section className="mt-12 border-t border-mist pt-10">
        <SectionHead
          title="Strengths & weaknesses"
          note="Performance across aptitude subtopics"
        />
        <div className="mt-6">
          {practiced.length > 0 ? (
            <MonoRoundedStreamChart data={practiced} />
          ) : (
            <p className="rounded-2xl border border-dashed border-mist px-6 py-10 text-center text-13 text-muted-foreground">
              Practice a few sessions and your performance stream will appear here.
            </p>
          )}
        </div>

        <div className="mt-10 grid grid-cols-1 gap-10 md:grid-cols-2">
          <InsightList
            title="Top strengths"
            dotClass="bg-[#5f8b66]"
            items={strengths}
            barClass="bg-[#5f8b66]"
            empty="Solve at least 3 questions in a subtopic to unlock strengths."
          />
          <InsightList
            title="Needs practice"
            dotClass="bg-[#b34048]"
            items={weaknesses}
            barClass="bg-[#b34048]"
            empty="Solve at least 3 questions in a subtopic to unlock weaknesses."
          />
        </div>
      </section>
    </div>
  );
}

function OverviewRing({ value, center, label, note }) {
  return (
    <div className="flex flex-col items-center text-center">
      <RingProgress value={value} size={116} strokeWidth={6}>
        <div className="flex flex-col items-center">{center}</div>
      </RingProgress>
      <p className="mt-4 text-[13px] font-medium text-ink">{label}</p>
      <p className="mt-0.5 text-[11px] text-muted-foreground">{note}</p>
    </div>
  );
}

function InlineStat({ value, label }) {
  return (
    <div className="flex flex-col items-center text-center">
      <span className="font-sans text-[18px] font-semibold leading-none tracking-[-0.02em] text-ink">
        {value}
      </span>
      <span className="mt-2 text-[10px] uppercase tracking-[0.08em] text-muted-foreground">
        {label}
      </span>
    </div>
  );
}

function SectionHead({ title, note }) {
  return (
    <div className="text-center">
      <h2 className="font-sans text-[16px] font-semibold leading-tight tracking-[-0.02em] text-ink">
        {title}
      </h2>
      <p className="mt-1 text-[12px] text-muted-foreground">{note}</p>
    </div>
  );
}

function DifficultyRow({ label, accuracy, attempted, total, color }) {
  return (
    <div>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className={`h-1.5 w-1.5 rounded-full ${color}`} />
          <span className="text-[13px] text-ink">{label}</span>
        </div>
        <span className="text-[13px] font-medium tabular-nums text-ink">
          {attempted === 0 ? "—" : `${accuracy}%`}
        </span>
      </div>
      <p className="mt-1 text-[11px] text-muted-foreground">
        {attempted}/{total} attempted
      </p>
    </div>
  );
}

function InsightList({ title, dotClass, items, barClass, empty }) {
  return (
    <div>
      <div className="flex items-center gap-2">
        <span className={`h-1.5 w-1.5 rounded-full ${dotClass}`} />
        <p className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
          {title}
        </p>
      </div>
      {items.length > 0 ? (
        <div className="mt-4 space-y-4">
          {items.map((item, idx) => (
            <div key={item.name}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="truncate text-[13px] text-ink">{item.name}</span>
                <span className="shrink-0 text-[12px] font-medium tabular-nums text-ink">
                  {item.accuracy}%
                </span>
              </div>
              <div className="mt-2 h-[3px] w-full overflow-hidden rounded-full bg-surface-soft">
                <div
                  className={`h-full rounded-full ${barClass} transition-all duration-500`}
                  style={{ width: `${item.accuracy}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-3 text-[12px] leading-[1.6] text-muted-foreground">{empty}</p>
      )}
    </div>
  );
}

function PerformanceChart({ data, metric }) {
  const values = data.map((d) => d[metric]);
  const max = Math.max(...values);
  const min = Math.min(...values);
  const range = max - min || 1;
  const chartHeight = 170;
  const step = 60;
  const yFor = (d) =>
    chartHeight - ((d[metric] - min) / range) * (chartHeight - 24) - 12;

  return (
    <div className="relative mx-auto w-full max-w-[640px]">
      <div className="flex items-end gap-3">
        <div className="flex h-[170px] flex-col justify-between pb-1 text-[10px] tabular-nums text-faint">
          <span>{max}</span>
          <span>{Math.round((max + min) / 2)}</span>
          <span>{min}</span>
        </div>

        <div className="relative min-w-0 flex-1">
          <svg
            viewBox={`0 0 ${data.length * step} ${chartHeight}`}
            className="h-[170px] w-full"
            preserveAspectRatio="none"
          >
            {[0, 0.25, 0.5, 0.75, 1].map((pct) => (
              <line
                key={pct}
                x1={0}
                y1={chartHeight * pct}
                x2={data.length * step}
                y2={chartHeight * pct}
                stroke="var(--color-mist)"
                strokeWidth={1}
              />
            ))}

            <defs>
              <linearGradient id="progressArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-graphite)" stopOpacity={0.1} />
                <stop offset="100%" stopColor="var(--color-graphite)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <path
              d={`M ${data
                .map((d, i) => `${i * step + step / 2},${yFor(d)}`)
                .join(" L ")} L ${(data.length - 1) * step + step / 2},${chartHeight} L ${step / 2},${chartHeight} Z`}
              fill="url(#progressArea)"
            />
            <polyline
              points={data.map((d, i) => `${i * step + step / 2},${yFor(d)}`).join(" ")}
              fill="none"
              stroke="var(--color-graphite)"
              strokeWidth={1.75}
              strokeLinecap="round"
              strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
            />
            {data.map((d, i) => (
              <circle
                key={i}
                cx={i * step + step / 2}
                cy={yFor(d)}
                r={3.5}
                fill="var(--color-surface)"
                stroke="var(--color-graphite)"
                strokeWidth={1.5}
              >
                <title>{`${d.month}: ${metric === "accuracy" ? `${d.accuracy}%` : d.questionsSolved}`}</title>
              </circle>
            ))}
          </svg>

          <div className="mt-2 flex justify-between text-[10px] uppercase tracking-[0.06em] text-faint">
            {data.map((d) => (
              <span key={d.month}>{d.month}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
