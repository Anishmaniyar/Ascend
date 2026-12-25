import Link from "next/link";

/* Thin strip of topics / company sheets Ascend supports. Illustrative. */
const ITEMS = [
  { label: "Quantitative Aptitude", href: "#" },
  { label: "Logical Reasoning", href: "#" },
  { label: "Verbal Ability", href: "#" },
  { label: "TCS NQT", href: "#" },
  { label: "Infosys", href: "#" },
  { label: "Accenture", href: "#" },
  { label: "Wipro", href: "#" },
  { label: "Cognizant", href: "#" },
];

export default function TopicsStrip() {
  return (
    <section className="px-4 sm:px-6 md:px-8">
      <div className="mx-auto max-w-[960px]">
        <div className="flex items-center gap-x-6 gap-y-3 border-y border-mist py-6 overflow-x-auto scrollbar-hide sm:overflow-visible sm:flex-nowrap md:py-8">
          {ITEMS.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="whitespace-nowrap flex items-center gap-2 rounded-lg border border-mist bg-surface px-3 py-1.5 text-sm font-medium tracking-[-0.01em] text-slate transition-colors hover:border-ink hover:text-ink"
              style={{ flexShrink: 0 }}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
