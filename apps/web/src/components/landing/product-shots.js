import {
  Home,
  Layers,
  Building2,
  ClipboardCheck,
  BarChart3,
  Trophy,
  Zap,
  Clock,
  Bell,
  Flame,
  Target,
  Timer,
  Check,
  Brain,
  ListChecks,
  TrendingUp,
  Play,
  Users,
  Calendar,
  BookOpen,
  Gauge,
} from "lucide-react";
import Logo from "@/components/ui/Logo";

/* ============================================================
   Snapshot primitives — a hand-built miniature of the Ascend app.
   Every visual is HTML/CSS + icons; no raster screenshots anywhere.
   ============================================================ */

const RAIL_ITEMS = [
  { id: "dashboard", Icon: Home },
  { id: "progress", Icon: BarChart3 },
  { id: "topics", Icon: Layers },
  { id: "sheets", Icon: Building2 },
  { id: "contests", Icon: Zap },
  { id: "leaderboard", Icon: Trophy },
  { id: "practice", Icon: ClipboardCheck },
  { id: "history", Icon: Clock },
];

export function ShotWindow({ url, active = "dashboard", solo = false, children }) {
  return (
    <div className="shot" aria-hidden="true">
      <div className="shot__chrome">
        <span className="shot__dots">
          <i />
          <i />
          <i />
        </span>
        <span className="shot__address">{url}</span>
      </div>
      <div className={`shot__body${solo ? " shot__body--solo" : ""}`}>
        {!solo && (
          <aside className="shot__rail">
            <span className="shot__brand">
              <Logo className="shot__brand-logo" />
            </span>
            <nav className="shot__rail-nav">
              {RAIL_ITEMS.map((item) => {
                const Icon = item.Icon;
                return (
                  <span
                    key={item.id}
                    className={`shot__rail-tile${
                      active === item.id ? " is-active" : ""
                    }`}
                  >
                    <Icon size={15} strokeWidth={1.8} />
                  </span>
                );
              })}
            </nav>
            <span className="shot__rail-foot">
              <Bell size={15} strokeWidth={1.8} />
            </span>
            <span className="shot__avatar">A</span>
          </aside>
        )}
        <div className="shot__main">{children}</div>
      </div>
    </div>
  );
}

export function ShotTopbar({ title, status, tone = "neutral" }) {
  return (
    <div className="shot-topbar">
      <span className="shot-topbar__title">{title}</span>
      {status && (
        <span className={`shot-pill shot-pill--${tone}`}>
          <i aria-hidden="true" />
          {status}
        </span>
      )}
    </div>
  );
}

export function ShotHeader({ eyebrow, title, muted, sub, action }) {
  return (
    <div className="shot-head">
      <div className="shot-head__copy">
        {eyebrow && <span className="shot-head__eyebrow">{eyebrow}</span>}
        <p className="shot-head__title">
          {title}
          {muted && <span>{muted}</span>}
        </p>
        {sub && <p className="shot-head__sub">{sub}</p>}
      </div>
      {action && <span className="shot-btn">{action}</span>}
    </div>
  );
}

export function ShotKpis({ items }) {
  return (
    <div className="shot-kpis" style={{ "--cols": items.length }}>
      {items.map((item) => {
        const Icon = item.Icon;
        return (
          <div key={item.label} className="shot-kpi">
            <span className="shot-kpi__label">
              {Icon && <Icon size={11} strokeWidth={1.8} />}
              {item.label}
            </span>
            <span className="shot-kpi__value">{item.value}</span>
            {item.hint && <span className="shot-kpi__hint">{item.hint}</span>}
          </div>
        );
      })}
    </div>
  );
}

export function ShotPanel({ title, meta, children, className = "" }) {
  return (
    <section className={`shot-panel ${className}`.trim()}>
      {(title || meta) && (
        <header className="shot-panel__head">
          <span>{title}</span>
          {meta && <span className="shot-panel__meta">{meta}</span>}
        </header>
      )}
      <div className="shot-panel__body">{children}</div>
    </section>
  );
}

export function ShotTag({ variant = "neutral", children }) {
  return <span className={`shot-tag shot-tag--${variant}`}>{children}</span>;
}

export function ShotRow({ Icon, title, sub, tag, tagVariant = "neutral", bar }) {
  return (
    <div className="shot-row">
      {Icon && (
        <span className="shot-row__icon">
          <Icon size={13} strokeWidth={1.8} />
        </span>
      )}
      <div className="shot-row__text">
        <span className="shot-row__title">{title}</span>
        {sub && <span className="shot-row__sub">{sub}</span>}
        {typeof bar === "number" && (
          <span className="shot-row__track">
            <i style={{ width: `${bar}%` }} />
          </span>
        )}
      </div>
      {tag && <ShotTag variant={tagVariant}>{tag}</ShotTag>}
    </div>
  );
}

export function ShotBars({ rows }) {
  return (
    <div className="shot-bars">
      {rows.map((row) => (
        <div key={row.label} className="shot-bar">
          <span className="shot-bar__label">{row.label}</span>
          <span className="shot-bar__track">
            <i
              className={row.tone ? `is-${row.tone}` : ""}
              style={{ width: `${row.pct}%` }}
            />
          </span>
          <span className="shot-bar__value">{row.value}</span>
        </div>
      ))}
    </div>
  );
}

export function ShotTable({ columns, rows }) {
  const template = columns.map((c) => c.width || "1fr").join(" ");
  return (
    <div className="shot-table">
      <div
        className="shot-table__head"
        style={{ gridTemplateColumns: template }}
      >
        {columns.map((c) => (
          <span key={c.label}>{c.label}</span>
        ))}
      </div>
      {rows.map((row, ri) => (
        <div
          key={ri}
          className={`shot-table__row${row.highlight ? " is-current" : ""}`}
          style={{ gridTemplateColumns: template }}
        >
          {row.cells.map((cell, ci) => (
            <span key={ci} className={cell.className || ""}>
              {cell.value ?? cell}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

export function ShotFlow({ steps }) {
  return (
    <div className="shot-flow">
      {steps.map((step, i) => (
        <div
          key={i}
          className={`shot-flow__step is-${step.state || "todo"}`}
        >
          <span className="shot-flow__dot" />
          <span className="shot-flow__label">{step.label}</span>
        </div>
      ))}
    </div>
  );
}

export function ShotChips({ items, active = 0 }) {
  return (
    <div className="shot-chips">
      {items.map((item, i) => (
        <span key={item} className={`shot-chip${i === active ? " is-active" : ""}`}>
          {item}
        </span>
      ))}
    </div>
  );
}

export function ShotOptions({ options, selected = 1, correct }) {
  return (
    <div className="shot-options">
      {options.map((option, i) => {
        const isSelected = i === selected;
        const isCorrect = correct === i;
        return (
          <div
            key={option}
            className={`shot-option${isSelected ? " is-selected" : ""}${
              isSelected && isCorrect ? " is-correct" : ""
            }`}
          >
            <span className="shot-option__key">
              {String.fromCharCode(65 + i)}
            </span>
            <span className="shot-option__text">{option}</span>
            {isSelected && (
              <span className="shot-option__state">
                {isCorrect ? "Correct" : "Selected"}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function ShotFields({ fields }) {
  return (
    <div className="shot-fields">
      {fields.map((field) => (
        <div key={field.label} className="shot-field">
          <span className="shot-field__label">{field.label}</span>
          <span
            className={`shot-field__control${
              field.accent ? " is-accent" : ""
            }`}
          >
            {field.placeholder}
          </span>
        </div>
      ))}
    </div>
  );
}

export function ShotChart({ heights, activeIndex = -1 }) {
  return (
    <div className="shot-chart">
      {heights.map((h, i) => (
        <span
          key={i}
          className={i === activeIndex ? "is-active" : ""}
          style={{ height: `${h}%` }}
        />
      ))}
    </div>
  );
}

/* ============================================================
   Screen mocks — mirror the real authenticated Ascend routes.
   ============================================================ */

export function DashboardShot() {
  return (
    <ShotWindow url="ascend.app/dashboard" active="dashboard">
      <ShotTopbar title="Dashboard" status="7-day streak" tone="positive" />
      <div className="shot-pad">
        <ShotHeader
          eyebrow="Tuesday · 16:40"
          title="Good afternoon, Ananya."
          muted="Your prep, carried forward."
          sub="You've solved 486 questions across 34 sessions. Pick up a topic or keep your streak going."
          action="Continue"
        />
        <ShotKpis
          items={[
            {
              Icon: ListChecks,
              label: "Questions solved",
              value: "486",
              hint: "32 this week",
            },
            {
              Icon: Target,
              label: "Accuracy",
              value: "78%",
              hint: "+4% this month",
            },
            { Icon: Flame, label: "Day streak", value: "7", hint: "Best 14" },
          ]}
        />
        <div className="shot-grid shot-grid--2">
          <ShotPanel title="Recommended next" meta="Based on accuracy">
            <ShotRow
              Icon={Layers}
              title="Time & Work"
              sub="Quantitative · 68% accuracy"
              tag="Focus"
              tagVariant="warning"
            />
            <ShotRow
              Icon={Brain}
              title="Syllogisms"
              sub="Logical Reasoning · 74% accuracy"
              tag="Practice"
              tagVariant="accent"
            />
            <ShotRow
              Icon={BookOpen}
              title="Reading Comprehension"
              sub="Verbal Ability · 81% accuracy"
              tag="Strong"
              tagVariant="positive"
            />
          </ShotPanel>
          <ShotPanel title="Accuracy by topic" meta="Last 30 days">
            <ShotBars
              rows={[
                { label: "QUANT", pct: 82, value: "82%" },
                { label: "LOGIC", pct: 74, value: "74%" },
                { label: "VERBAL", pct: 63, value: "63%", tone: "positive" },
                { label: "DI", pct: 51, value: "51%", tone: "negative" },
              ]}
            />
          </ShotPanel>
        </div>
        <ShotPanel title="Recent sessions" meta="Last 5 attempts">
          <ShotRow
            Icon={ClipboardCheck}
            title="Profit & Loss"
            sub="18 questions · Yesterday"
            tag="83%"
            tagVariant="positive"
          />
          <ShotRow
            Icon={Clock}
            title="Time & Work"
            sub="20 questions · 2 days ago"
            tag="76%"
            tagVariant="neutral"
          />
          <ShotRow
            Icon={ClipboardCheck}
            title="TCS NQT · Set 08"
            sub="25 questions · 4 days ago"
            tag="81%"
            tagVariant="accent"
          />
        </ShotPanel>
      </div>
    </ShotWindow>
  );
}

export function PracticeShot() {
  return (
    <ShotWindow url="ascend.app/practice/session" active="practice">
      <ShotTopbar title="Practice session" status="Auto-saved" tone="positive" />
      <div className="shot-pad">
        <ShotHeader
          eyebrow="Time & Work · Medium"
          title="Question 7 of 20"
          sub="A and B together can complete a work in 12 days. B alone takes 20 days to complete the same work. How long will A alone take?"
          action="Next"
        />
        <div className="shot-grid shot-grid--practice">
          <ShotPanel title="Choose the correct answer" meta="Single option">
            <ShotOptions
              options={["24 days", "30 days", "28 days", "32 days"]}
              selected={1}
              correct={1}
            />
            <div className="shot-explain">
              <span>Explanation</span>
              <p>
                A&apos;s one-day work = 1/12 − 1/20 = 1/30, so A alone takes 30
                days.
              </p>
            </div>
          </ShotPanel>
          <ShotPanel title="Session" meta="Practice mode">
            <ShotRow
              Icon={Timer}
              title="Time left"
              sub="Untimed practice"
              tag="18:42"
              tagVariant="neutral"
            />
            <ShotRow
              Icon={Check}
              title="Answered"
              sub="7 of 20 questions"
              tag="35%"
              tagVariant="accent"
            />
            <ShotRow
              Icon={Target}
              title="Accuracy"
              sub="6 correct so far"
              tag="84%"
              tagVariant="positive"
            />
            <div className="shot-mini-nav">
              {Array.from({ length: 10 }).map((_, i) => (
                <span
                  key={i}
                  className={
                    i === 6
                      ? "is-current"
                      : i < 6
                        ? "is-done"
                        : ""
                  }
                >
                  {i + 1}
                </span>
              ))}
            </div>
          </ShotPanel>
        </div>
      </div>
    </ShotWindow>
  );
}

export function TopicsShot() {
  return (
    <ShotWindow url="ascend.app/topics" active="topics">
      <ShotTopbar title="Topics" status="4 tracks" tone="accent" />
      <div className="shot-pad">
        <ShotHeader
          eyebrow="Curriculum"
          title="A structured path"
          muted="to better preparation."
          sub="Explore quantitative aptitude, logical reasoning and verbal ability topic by topic."
          action="Start learning"
        />
        <ShotKpis
          items={[
            { Icon: Layers, label: "Tracks", value: "4", hint: "36 subtopics" },
            { Icon: ListChecks, label: "Questions", value: "810", hint: "486 solved" },
            { Icon: Gauge, label: "Overall", value: "43%", hint: "Progress" },
          ]}
        />
        <div className="shot-grid shot-grid--2">
          <ShotPanel title="Quantitative Aptitude" meta="12 subtopics · 320 Qs">
            <ShotRow
              Icon={Layers}
              title="Percentages"
              sub="24 questions · 82% accuracy"
              tag="72%"
              tagVariant="positive"
              bar={72}
            />
            <ShotRow
              Icon={Layers}
              title="Profit & Loss"
              sub="28 questions · 76% accuracy"
              tag="58%"
              tagVariant="accent"
              bar={58}
            />
            <ShotRow
              Icon={Layers}
              title="Time & Work"
              sub="30 questions · 68% accuracy"
              tag="41%"
              tagVariant="warning"
              bar={41}
            />
          </ShotPanel>
          <ShotPanel title="Logical & Verbal" meta="14 subtopics · 370 Qs">
            <ShotRow
              Icon={Brain}
              title="Syllogisms"
              sub="Logical Reasoning · 74%"
              tag="64%"
              tagVariant="accent"
              bar={64}
            />
            <ShotRow
              Icon={BookOpen}
              title="Reading Comprehension"
              sub="Verbal Ability · 81%"
              tag="77%"
              tagVariant="positive"
              bar={77}
            />
            <ShotRow
              Icon={Target}
              title="Error Spotting"
              sub="Verbal Ability · 69%"
              tag="52%"
              tagVariant="warning"
              bar={52}
            />
          </ShotPanel>
        </div>
      </div>
    </ShotWindow>
  );
}

export function SheetsShot() {
  return (
    <ShotWindow url="ascend.app/sheets" active="sheets">
      <ShotTopbar title="Company Sheets" status="5 active" tone="accent" />
      <div className="shot-pad">
        <ShotHeader
          eyebrow="Placement prep"
          title="Prepare for the companies"
          muted="you want to join."
          sub="Pattern-based question sets organised around real placement requirements."
          action="Explore sheets"
        />
        <div className="shot-grid shot-grid--2">
          <ShotPanel title="Active sheets" meta="Sorted by progress">
            <ShotRow
              Icon={Building2}
              title="TCS NQT"
              sub="12 sheets · 150 questions"
              tag="64%"
              tagVariant="accent"
              bar={64}
            />
            <ShotRow
              Icon={Building2}
              title="Infosys SP"
              sub="10 sheets · 120 questions"
              tag="41%"
              tagVariant="warning"
              bar={41}
            />
            <ShotRow
              Icon={Building2}
              title="Accenture ADF"
              sub="8 sheets · 90 questions"
              tag="28%"
              tagVariant="neutral"
              bar={28}
            />
            <ShotRow
              Icon={Building2}
              title="Capgemini Exceller"
              sub="6 sheets · 75 questions"
              tag="73%"
              tagVariant="positive"
              bar={73}
            />
          </ShotPanel>
          <ShotPanel title="Up next" meta="TCS NQT">
            <div className="shot-callout">
              <span className="shot-callout__eyebrow">Set 08 · Medium</span>
              <p className="shot-callout__title">TCS NQT · Set 08</p>
              <p className="shot-callout__sub">
                25 questions · 60 min · Test mode
              </p>
              <span className="shot-btn shot-btn--block">
                <Play size={11} strokeWidth={2} />
                Continue sheet
              </span>
              <div className="shot-progress">
                <i style={{ width: "42%" }} />
              </div>
              <span className="shot-callout__foot">
                5 of 12 sheets complete
              </span>
            </div>
          </ShotPanel>
        </div>
      </div>
    </ShotWindow>
  );
}

export function ContestsShot() {
  return (
    <ShotWindow url="ascend.app/contests" active="contests">
      <ShotTopbar title="Contests" status="Live this week" tone="positive" />
      <div className="shot-pad">
        <ShotHeader
          eyebrow="Weekly contests"
          title="Challenge yourself"
          muted="beyond practice."
          sub="Compete on timed aptitude sets and see where you stand."
          action="View schedule"
        />
        <div className="shot-grid shot-grid--2">
          <ShotPanel title="Upcoming" meta="This weekend">
            <div className="shot-callout">
              <span className="shot-chips">
                <span className="shot-chip is-active">Weekly</span>
                <span className="shot-chip">Registration open</span>
              </span>
              <p className="shot-callout__title">Weekly Aptitude Contest</p>
              <p className="shot-callout__sub">
                Mixed aptitude · 30 questions · 60 min
              </p>
              <div className="shot-meta-row">
                <span><Calendar size={11} /> Aug 31</span>
                <span><Clock size={11} /> 10:00 AM</span>
                <span><Users size={11} /> 12.4K</span>
              </div>
              <span className="shot-btn shot-btn--block">Register now</span>
            </div>
          </ShotPanel>
          <ShotPanel title="Last result" meta="Weekly Contest #45">
            <ShotKpis
              items={[
                { label: "Score", value: "24/30", hint: "80%" },
                { label: "Rank", value: "#142", hint: "Top 8%" },
                { label: "Percentile", value: "88.5", hint: "Ahead" },
              ]}
            />
            <div className="shot-progress">
              <i style={{ width: "88%" }} />
            </div>
            <p className="shot-callout__foot">
              Ahead of 88.5% of participants
            </p>
          </ShotPanel>
        </div>
        <ShotPanel title="Recent attempts" meta="Past contests">
          <ShotRow
            Icon={Zap}
            title="Weekly Contest #45"
            sub="30 questions · 4 days ago"
            tag="80%"
            tagVariant="positive"
          />
          <ShotRow
            Icon={Zap}
            title="TCS Placement Sprint"
            sub="25 questions · 2 weeks ago"
            tag="76%"
            tagVariant="accent"
          />
        </ShotPanel>
      </div>
    </ShotWindow>
  );
}

export function ProgressShot() {
  return (
    <ShotWindow url="ascend.app/progress" active="progress">
      <ShotTopbar title="Progress" status="+4% this month" tone="positive" />
      <div className="shot-pad">
        <ShotHeader
          eyebrow="Insights"
          title="See the curve,"
          muted="not just the score."
          sub="Track accuracy, solved counts and momentum over time."
          action="View report"
        />
        <ShotKpis
          items={[
            { Icon: Target, label: "Accuracy", value: "78%", hint: "+4% this month" },
            { Icon: ListChecks, label: "Solved", value: "486", hint: "32 this week" },
            { Icon: TrendingUp, label: "Topics done", value: "9/36", hint: "3 in progress" },
            { Icon: Flame, label: "Streak", value: "6 days", hint: "Best 14" },
          ]}
        />
        <div className="shot-grid shot-grid--progress">
          <ShotPanel title="Performance trend" meta="Last 12 weeks">
            <ShotChart
              heights={[34, 48, 40, 58, 52, 66, 60, 72, 68, 78, 74, 86]}
              activeIndex={11}
            />
            <ShotFlow
              steps={[
                { label: "Start", state: "done" },
                { label: "Week 3", state: "done" },
                { label: "Week 6", state: "done" },
                { label: "Week 9", state: "done" },
                { label: "Now", state: "active" },
              ]}
            />
          </ShotPanel>
          <ShotPanel title="Topic mastery" meta="By accuracy">
            <ShotBars
              rows={[
                { label: "QUANT", pct: 78, value: "78%" },
                { label: "LOGIC", pct: 64, value: "64%", tone: "positive" },
                { label: "VERBAL", pct: 58, value: "58%" },
                { label: "DI", pct: 46, value: "46%", tone: "negative" },
              ]}
            />
          </ShotPanel>
        </div>
      </div>
    </ShotWindow>
  );
}

export function LeaderboardShot() {
  return (
    <ShotWindow url="ascend.app/leaderboard" active="leaderboard">
      <ShotTopbar title="Leaderboards" status="Updated live" tone="accent" />
      <div className="shot-pad">
        <ShotHeader
          eyebrow="Leaderboard"
          title="Your effort"
          muted="deserves recognition."
          sub="Track your rank, earn XP and compare your progress with other learners."
          action="View profile"
        />
        <ShotChips
          items={["Overall", "Questions", "Accuracy", "Streak"]}
          active={0}
        />
        <ShotPanel title="Top learners" meta="This week">
          <ShotTable
            columns={[
              { label: "Rank", width: "44px" },
              { label: "Learner", width: "1fr" },
              { label: "Solved", width: "64px" },
              { label: "XP", width: "64px" },
            ]}
            rows={[
              {
                cells: ["01", "Arjun Kumar", "428", "1,842"],
              },
              {
                cells: ["02", "Riya Sharma", "401", "1,756"],
              },
              {
                cells: ["03", "Priya Mehta", "389", "1,684"],
              },
              {
                cells: ["04", "Nikhil Kapoor", "362", "1,590"],
              },
              {
                highlight: true,
                cells: ["347", "Ananya Maniyar · You", "148", "610"],
              },
            ]}
          />
        </ShotPanel>
        <ShotPanel title="Your badges" meta="3 earned">
          <div className="shot-chips">
            <span className="shot-chip is-active">First Step</span>
            <span className="shot-chip">Week Warrior</span>
            <span className="shot-chip">Century Club</span>
          </div>
        </ShotPanel>
      </div>
    </ShotWindow>
  );
}

export function AdminShot() {
  return (
    <ShotWindow url="ascend.app/admin" active="topics">
      <ShotTopbar title="Admin console" status="Question bank" tone="accent" />
      <div className="shot-pad">
        <ShotHeader
          eyebrow="Content operations"
          title="Question bank."
          muted="Every topic, every question, in order."
          sub="Create and maintain curriculum, company sheets and contests from one console."
          action="New question"
        />
        <ShotChips items={["Topics", "Subtopics", "Questions"]} active={0} />
        <ShotKpis
          items={[
            { Icon: Layers, label: "Topics", value: "4", hint: "Active tracks" },
            { Icon: BookOpen, label: "Subtopics", value: "36", hint: "Published" },
            { Icon: ListChecks, label: "Questions", value: "810", hint: "In bank" },
          ]}
        />
        <div className="shot-grid shot-grid--2">
          <ShotPanel title="Topic tree" meta="4 topics">
            <ShotRow
              Icon={Layers}
              title="Quantitative Aptitude"
              sub="12 subtopics · 320 questions"
              tag="Active"
              tagVariant="positive"
            />
            <ShotRow
              Icon={Layers}
              title="Logical Reasoning"
              sub="10 subtopics · 210 questions"
              tag="Active"
              tagVariant="positive"
            />
            <ShotRow
              Icon={Layers}
              title="Verbal Ability"
              sub="8 subtopics · 160 questions"
              tag="Active"
              tagVariant="positive"
            />
            <ShotRow
              Icon={Layers}
              title="Data Interpretation"
              sub="6 subtopics · 120 questions"
              tag="Draft"
              tagVariant="warning"
            />
          </ShotPanel>
          <ShotPanel title="Recent additions" meta="Question bank">
            <ShotFields
              fields={[
                {
                  label: "Question title",
                  placeholder: "A train crosses a pole in 25 seconds…",
                },
                {
                  label: "Subtopic",
                  placeholder: "Time, Speed & Distance",
                },
              ]}
            />
            <ShotTable
              columns={[
                { label: "Code", width: "58px" },
                { label: "Type", width: "1fr" },
                { label: "Level", width: "52px" },
              ]}
              rows={[
                { cells: ["Q-118", "Time & Work", "Medium"] },
                { cells: ["Q-117", "Percentages", "Easy"] },
                { cells: ["Q-116", "Syllogisms", "Hard"] },
              ]}
            />
          </ShotPanel>
        </div>
      </div>
    </ShotWindow>
  );
}

export function HistoryShot() {
  return (
    <ShotWindow url="ascend.app/practice-history" active="history">
      <ShotTopbar title="Practice history" status="34 sessions" tone="neutral" />
      <div className="shot-pad">
        <ShotHeader
          eyebrow="Every attempt"
          title="Look back to"
          muted="move forward."
          sub="Revisit previous sessions and understand how your preparation is tracking."
          action="Review latest"
        />
        <ShotChips
          items={["All", "Practice", "Tests", "Company"]}
          active={0}
        />
        <ShotPanel title="Recent sessions" meta="Page 1 of 7">
          <ShotTable
            columns={[
              { label: "Session", width: "1fr" },
              { label: "Mode", width: "70px" },
              { label: "Score", width: "52px" },
              { label: "Accuracy", width: "66px" },
            ]}
            rows={[
              { cells: ["Quantitative Aptitude", "Practice", "18/20", "84%"] },
              { cells: ["Logical Reasoning", "Practice", "16/20", "76%"] },
              { cells: ["TCS NQT · Set 08", "Test", "22/25", "81%"] },
              { cells: ["Verbal Ability", "Practice", "15/18", "88%"] },
              { cells: ["Aptitude Mock · 03", "Test", "24/30", "79%"] },
            ]}
          />
        </ShotPanel>
        <div className="shot-grid shot-grid--2">
          <ShotPanel title="Time practised" meta="This week">
            <ShotChart heights={[30, 52, 42, 68, 48, 74, 60]} activeIndex={5} />
          </ShotPanel>
          <ShotPanel title="Momentum" meta="Last 30 days">
            <ShotBars
              rows={[
                { label: "SESSIONS", pct: 68, value: "34" },
                { label: "STREAK", pct: 50, value: "7d" },
                { label: "BEST", pct: 92, value: "14d", tone: "positive" },
              ]}
            />
          </ShotPanel>
        </div>
      </div>
    </ShotWindow>
  );
}

export const SHOTS = {
  dashboard: DashboardShot,
  practice: PracticeShot,
  topics: TopicsShot,
  sheets: SheetsShot,
  contests: ContestsShot,
  progress: ProgressShot,
  leaderboard: LeaderboardShot,
  admin: AdminShot,
  history: HistoryShot,
};
