"use client";

import { useId } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";

/**
 * MonoRoundedStreamChart — stream/area chart for subtopic performance.
 *
 * Props:
 *   data     — array of { name, accuracy, attempted, solved }
 *   compact  — smaller height variant
 */
export default function MonoRoundedStreamChart({
  data = [],
  compact = false,
}) {
  const idPrefix = useId().replace(/:/g, "");

  const maxAttempted = Math.max(...data.map((d) => d.attempted), 1);
  const chartData = data.map((d) => ({
    t: d.name.length > 10 ? d.name.slice(0, 10) + "…" : d.name,
    fullName: d.name,
    accuracy: d.accuracy,
    activity: Math.round((d.attempted / maxAttempted) * 100),
    attempted: d.attempted,
    solved: d.solved,
  }));

  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border border-mist bg-surface p-4 sm:p-5 ${
        compact ? "h-[220px] sm:h-[268px]" : ""
      }`}
    >
      <div className="relative">
        <svg className="pointer-events-none absolute h-0 w-0">
          <defs>
            <linearGradient id={`${idPrefix}-g1`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--color-graphite)" stopOpacity={0.14} />
              <stop offset="100%" stopColor="var(--color-graphite)" stopOpacity={0} />
            </linearGradient>
            <linearGradient id={`${idPrefix}-g2`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--color-ember)" stopOpacity={0.16} />
              <stop offset="100%" stopColor="var(--color-ember)" stopOpacity={0} />
            </linearGradient>
          </defs>
        </svg>

        <ResponsiveContainer width="100%" height={compact ? 150 : 200}>
          <AreaChart
            data={chartData}
            margin={{ top: 12, right: 12, left: -22, bottom: 0 }}
          >
            <XAxis
              dataKey="t"
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 10, fill: "var(--color-slate)" }}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 10, fill: "var(--color-slate)" }}
            />
            <Tooltip
              cursor={{ stroke: "var(--color-mist)", strokeWidth: 1 }}
              content={({ active, payload, label }) => {
                if (!active || !payload || payload.length === 0) return null;
                const item = chartData.find((d) => d.t === label);
                return (
                  <div className="pointer-events-none z-50 rounded-xl border border-mist bg-surface px-3 py-2.5 text-[11px] text-ink shadow-[0_12px_32px_rgb(17_17_17/0.12)]">
                    <div className="mb-1.5 border-b border-mist pb-1 font-medium">
                      {item?.fullName ?? label}
                    </div>
                    <div className="flex items-center justify-between gap-5">
                      <span className="text-muted-foreground">Accuracy</span>
                      <span className="font-medium tabular-nums">{item?.accuracy}%</span>
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-5">
                      <span className="text-muted-foreground">Attempted</span>
                      <span className="font-medium tabular-nums">{item?.attempted}</span>
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-5">
                      <span className="text-muted-foreground">Solved</span>
                      <span className="font-medium tabular-nums">{item?.solved}</span>
                    </div>
                  </div>
                );
              }}
            />
            <Area
              type="natural"
              dataKey="accuracy"
              name="Accuracy"
              stroke="var(--color-graphite)"
              strokeWidth={1.75}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill={`url(#${idPrefix}-g1)`}
              animationDuration={700}
            />
            <Area
              type="natural"
              dataKey="activity"
              name="Activity"
              stroke="var(--color-ember)"
              strokeWidth={1.25}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill={`url(#${idPrefix}-g2)`}
              animationDuration={800}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-2 flex items-center justify-center gap-5 text-[10px] uppercase tracking-[0.08em] text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-ink" />
          Accuracy
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-ember" />
          Activity
        </span>
      </div>
    </div>
  );
}
