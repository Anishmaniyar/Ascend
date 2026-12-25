import Link from "next/link";
import { ArrowRightIcon } from "@/components/ui/icons";

export function Rule() {
  return (
    <div className="editorial-rule" aria-hidden="true">
      <span className="editorial-plus editorial-plus--left" />
      <span className="editorial-plus editorial-plus--right" />
    </div>
  );
}

export function Section({ title, note, action, children }) {
  return (
    <section className="grid gap-6 py-10 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] sm:gap-12 sm:py-12">
      <div>
        <h2 className="font-sans text-[14px] font-semibold leading-tight tracking-[-0.01em] text-ink">
          {title}
        </h2>
        {note && (
          <p className="mt-2 max-w-[28ch] text-[12.5px] leading-[1.65] text-muted-foreground">
            {note}
          </p>
        )}
        {action && <div className="mt-4">{action}</div>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

export function SectionLink({ href, children }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1.5 text-[12px] text-muted-foreground transition-colors hover:text-ink"
    >
      {children}
      <ArrowRightIcon className="h-3 w-3" />
    </Link>
  );
}
