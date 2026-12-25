import Link from "next/link";
import { ArrowRightIcon } from "@/components/ui/icons";

function formatDate(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

// Props: `sessions` — live API rows { id, subtopic, topic, mode, score,
// total, accuracy, date }.
export default function PracticeHistoryList({ sessions } = {}) {
  const list = sessions || [];

  if (!sessions || sessions.length === 0) {
    return (
      <p className="text-13 leading-[1.6] text-muted-foreground">
        No practice sessions yet — pick a topic and start your first one.
      </p>
    );
  }

  return (
    <div className="divide-y divide-mist">
      {list.map((session, i) => (
        <Link
          key={session.id}
          href={`/practice-history/${session.id}`}
          className="group flex items-center gap-4 py-4 first:pt-0 last:pb-0"
        >
          <span className="w-5 shrink-0 font-sans text-[11px] tabular-nums text-faint">
            {String(i + 1).padStart(2, "0")}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium text-ink">
              {session.subtopic}
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {session.topic} · {session.mode}
            </p>
          </div>
          <div className="hidden text-right text-[11px] leading-[1.5] text-muted-foreground sm:block">
            <p>
              {session.score}/{session.total} correct
            </p>
            <p>{session.when || formatDate(session.date)}</p>
          </div>
          <span className="w-10 shrink-0 text-right font-sans text-[13px] tabular-nums text-ink">
            {session.accuracy}%
          </span>
          <ArrowRightIcon className="h-3.5 w-3.5 shrink-0 text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-ink" />
        </Link>
      ))}
    </div>
  );
}
