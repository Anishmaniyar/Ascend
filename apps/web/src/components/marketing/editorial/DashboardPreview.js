import { HomeIcon, LayersIcon, FlameIcon, ClockIcon } from "@/components/ui/icons";

/* Presentational dashboard preview for the marketing hero. Sample data —
   illustrative only, not connected to any API. */
const SAMPLE = {
  name: "Alex Riley",
  greeting: "Good morning",
  accuracy: 82,
  solved: 148,
  streak: 6,
  next: "Profit & Loss · 20 questions · Today",
};

const SIDEBAR = [
  { label: "Dashboard", icon: HomeIcon, active: true },
  { label: "Topics", icon: LayersIcon },
  { label: "Practice", icon: FlameIcon },
  { label: "History", icon: ClockIcon },
];

export default function DashboardPreview() {
  return (
    <div className="flex h-[620px] w-full max-w-[960px] items-start gap-0">
      {/* Sidebar */}
      <aside className="shrink-0 w-[210px] border-r border-mist p-5">
        <div className="flex items-center gap-2.5 mb-8">
          <span className="flex h-6 w-6 items-center justify-center rounded-[6px] bg-ink text-white font-sans text-[11px] font-semibold leading-none">
            A
          </span>
          <span className="font-sans text-[12px] font-semibold tracking-[-0.02em] text-ink">
            Ascend
          </span>
        </div>
        <nav className="space-y-1.5 mb-10">
          {SIDEBAR.map((item) => {
            const Icon = item.icon;
            return (
              <a
                key={item.label}
                href="#"
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors ${
                  item.active
                    ? "bg-ink text-white font-semibold shadow-sm"
                    : "text-muted-foreground hover:bg-surface-soft hover:text-ink"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </a>
            );
          })}
        </nav>
        <div className="space-y-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.1em] text-faint mb-1">
              Your overview
            </p>
            <p className="font-sans text-13 font-semibold text-ink">{SAMPLE.greeting}, {SAMPLE.name}</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <StatTile label="Accuracy" value={SAMPLE.accuracy + "%"} />
            <StatTile label="Solved" value={SAMPLE.solved} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <StatTile label="Streak" value={SAMPLE.streak + " days"} />
            <StatTile label="Next practice" value="Today" small />
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 p-8 min-w-0">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-sans text-[11px] uppercase tracking-[0.1em] text-faint mb-1">
              Continue where you left off
            </p>
            <h2 className="font-sans text-[20px] font-semibold tracking-[-0.02em] text-ink leading-tight">
              {SAMPLE.next.split(" · ")[0]}
            </h2>
          </div>
          <button className="btn-cta-outline shrink-0">
            Start
          </button>
        </div>

        <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <PreviewCard title="Timed practice" subtitle="Quantitative · Medium">
            <div className="mt-4 flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ash text-slate font-sans text-xs">
                20
              </span>
              <div>
                <p className="text-13 font-semibold text-ink">20 questions</p>
                <p className="text-11 text-faint">~30 min · Test mode</p>
              </div>
            </div>
          </PreviewCard>
          <PreviewCard title="Company sheets" subtitle="TCS NQT · Set 04">
            <div className="mt-4 flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate text-white font-sans text-xs">
                T
              </span>
              <div>
                <p className="text-13 font-semibold text-ink">25 questions</p>
                <p className="text-11 text-faint">60 min · Placement pattern</p>
              </div>
            </div>
          </PreviewCard>
          <PreviewCard title="Progress tracking" subtitle="This week">
            <div className="mt-4 flex items-center gap-3">
              <div className="h-1 w-16 rounded-full bg-mist">
                <div className="h-full w-[65%] rounded-full bg-ink" />
              </div>
              <div className="ml-3">
                <p className="text-13 font-semibold text-ink">65% complete</p>
                <p className="text-11 text-faint">4 of 6 subtopics</p>
              </div>
            </div>
          </PreviewCard>
        </div>
      </main>
    </div>
  );
}

function StatTile({ label, value, small }) {
  return (
    <div className="rounded-lg border border-mist bg-surface p-3">
      <p className="text-[10px] uppercase tracking-[0.1em] text-faint">{label}</p>
      <p className={`mt-1 font-sans ${small ? "text-12" : "text-14"} font-semibold tracking-[-0.01em] text-ink`}>
        {value}
      </p>
    </div>
  );
}

function PreviewCard({ title, subtitle, children }) {
  return (
    <div className="rounded-xl border border-mist bg-surface p-5">
      <p className="text-[10px] uppercase tracking-[0.1em] text-faint mb-2">
        {title}
      </p>
      <p className="text-11 text-faint mb-3">{subtitle}</p>
      {children}
    </div>
  );
}
