import { Fragment } from "react";
import {
  HomeIcon,
  ChartIcon,
  LayersIcon,
  BuildingIcon,
  ZapIcon,
  TrophyIcon,
  ArrowRightIcon,
} from "@/components/ui/icons";

/* Presentational dashboard preview for the marketing hero. Sample data —
   illustrative only, not connected to any API. */
const SIDEBAR_GROUPS = [
  [
    { label: "Dashboard", Icon: HomeIcon, active: true },
    { label: "Topics", Icon: LayersIcon },
    { label: "Progress", Icon: ChartIcon },
  ],
  [
    { label: "Sheets", Icon: BuildingIcon },
    { label: "Contests", Icon: ZapIcon },
    { label: "Leaderboards", Icon: TrophyIcon },
  ],
];

const ROWS = [
  { index: "01", label: "Percentages", meta: "Quantitative · 68% accuracy" },
  { index: "02", label: "Syllogisms", meta: "Logical Reasoning · 74% accuracy" },
  { index: "03", label: "Reading Comprehension", meta: "Verbal Ability · 81% accuracy" },
];

export default function DashboardPreview() {
  return (
    <div className="flex h-[480px] w-full bg-[#fafaf9] text-left sm:h-[540px]">
      {/* Slim icon-only sidebar */}
      <aside className="hidden w-12 shrink-0 flex-col items-center border-r border-[#e9e9e5] bg-[#f3f3f1] py-3 sm:flex">
        <span className="mb-5 flex h-6 w-6 items-center justify-center rounded-[6px] bg-ink font-sans text-[10px] font-semibold leading-none text-white">
          A
        </span>
        <nav className="flex flex-1 flex-col items-center gap-1.5">
          {SIDEBAR_GROUPS.map((group, gi) => (
            <Fragment key={gi}>
              {gi > 0 && (
                <span className="my-1.5 h-px w-4 bg-[#e2e2de]" aria-hidden="true" />
              )}
              {group.map((item) => (
                <span
                  key={item.label}
                  title={item.label}
                  className={`flex h-7 w-7 items-center justify-center rounded-[8px] ${
                    item.active
                      ? "bg-white text-ink shadow-[0_1px_2px_rgba(17,17,17,0.08)] ring-1 ring-black/5"
                      : "text-[#b0b3ad]"
                  }`}
                >
                  <item.Icon className="h-3.5 w-3.5" />
                </span>
              ))}
            </Fragment>
          ))}
        </nav>
        <div className="flex flex-col items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-[8px] border border-[#e2e2de] bg-white text-ink">
            <ZapIcon className="h-3.5 w-3.5" />
          </span>
          <span className="h-6 w-6 rounded-full bg-[#dcdcd7] ring-2 ring-white" />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Notice strip */}
        <div className="shrink-0 border-b border-[#efe7c9] bg-[#fbf6e3] py-1.5 text-center text-[10px] leading-[1.4] text-[#7a6425]">
          New: company-wise practice sheets for TCS, Infosys and Accenture are
          live.
        </div>

        <div className="flex flex-1 justify-center overflow-hidden px-4 py-5 sm:px-8 sm:py-7">
          {/* Centred content column with dotted edges */}
          <div className="relative h-full w-full max-w-[680px] border-x border-dotted border-[#cfd1ca] px-4 pt-1 sm:px-6">
            {/* Greeting */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[19px] leading-[1.14] tracking-[-0.025em] text-ink sm:text-[24px]">
                  Good afternoon, Alex.
                  <span className="block text-[#9a9fa6]">
                    Your prep, carried forward.
                  </span>
                </p>
                <p className="mt-2 hidden max-w-[42ch] text-[10.5px] leading-[1.6] text-muted-foreground sm:block">
                  You&apos;ve solved 148 questions across 14 sessions. Pick up a
                  topic or keep your streak going today.
                </p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full bg-ink px-3 py-1.5 text-[10px] font-medium text-white sm:self-center">
                Get started
                <ArrowRightIcon className="h-2.5 w-2.5" />
              </span>
            </div>

            <div className="editorial-rule -mx-4 my-4 sm:-mx-6">
              <span className="editorial-plus editorial-plus--left" />
              <span className="editorial-plus editorial-plus--right" />
            </div>

            {/* Activity */}
            <div className="grid gap-2 sm:grid-cols-[1fr_2fr] sm:gap-6">
              <p className="text-[11px] font-semibold text-ink">Activity</p>
              <div className="grid grid-cols-2 gap-4 sm:max-w-[300px]">
                <div>
                  <p className="text-[28px] font-medium leading-none tracking-[-0.03em] tabular-nums text-ink sm:text-[34px]">
                    148
                  </p>
                  <p className="mt-1.5 text-[10px] text-muted-foreground">
                    Questions solved
                  </p>
                </div>
                <div className="border-l border-[#e9e9e5] pl-4">
                  <p className="text-[28px] font-medium leading-none tracking-[-0.03em] tabular-nums text-ink sm:text-[34px]">
                    6
                  </p>
                  <p className="mt-1.5 text-[10px] text-muted-foreground">
                    Day streak
                  </p>
                </div>
              </div>
            </div>

            <div className="editorial-rule -mx-4 my-4 sm:-mx-6">
              <span className="editorial-plus editorial-plus--left" />
              <span className="editorial-plus editorial-plus--right" />
            </div>

            {/* Recommended rows */}
            <div className="grid gap-2 sm:grid-cols-[1fr_2fr] sm:gap-6">
              <div>
                <p className="text-[11px] font-semibold text-ink">Recommended</p>
                <p className="mt-1 hidden max-w-[18ch] text-[10px] leading-[1.5] text-muted-foreground sm:block">
                  Where to focus next, based on your accuracy.
                </p>
              </div>
              <div className="divide-y divide-[#eee]">
                {ROWS.map((row) => (
                  <div
                    key={row.index}
                    className="flex items-center gap-3 py-2 first:pt-0 last:pb-0"
                  >
                    <span className="text-[9.5px] tabular-nums text-faint">
                      {row.index}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11px] font-medium text-ink">
                        {row.label}
                      </p>
                      <p className="truncate text-[9.5px] text-muted-foreground">
                        {row.meta}
                      </p>
                    </div>
                    <ArrowRightIcon className="h-3 w-3 shrink-0 text-faint" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
