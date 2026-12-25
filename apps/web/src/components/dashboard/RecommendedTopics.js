import Link from "next/link";
import RingProgress from "@/components/charts/RingProgress";
import { ArrowRightIcon } from "@/components/ui/icons";

// Props: `topics` — live API rows { topic, accuracy, solved, reason }.
export default function RecommendedTopics({ topics } = {}) {
  const list = (topics || []).map((t) => ({
    id: t.id || t.topic,
    ...t,
  }));

  if (!topics || topics.length === 0) {
    return (
      <p className="text-13 leading-[1.6] text-muted-foreground">
        Not enough practice data yet — solve a few sessions and we&apos;ll point
        out where to focus.
      </p>
    );
  }

  return (
    <div className="divide-y divide-mist">
      {list.map((topic, i) => (
        <Link
          key={topic.id}
          href="/topics"
          className="group flex items-center gap-4 py-4 first:pt-0 last:pb-0"
        >
          <span className="w-5 shrink-0 font-sans text-[11px] tabular-nums text-faint">
            {String(i + 1).padStart(2, "0")}
          </span>
          <RingProgress value={topic.accuracy} size={34} strokeWidth={2.5}>
            <span className="font-sans text-[9px] tabular-nums text-ink">
              {topic.accuracy}%
            </span>
          </RingProgress>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium text-ink">
              {topic.topic}
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {topic.reason} · {topic.solved} solved
            </p>
          </div>
          <ArrowRightIcon className="h-3.5 w-3.5 shrink-0 text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-ink" />
        </Link>
      ))}
    </div>
  );
}
