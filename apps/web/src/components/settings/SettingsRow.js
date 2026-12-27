"use client";

import {
  User,
  Fingerprint,
  Users,
  Calendar,
  MapPin,
  Globe,
  GitFork,
  Link,
  Code,
  AtSign,
  FileText,
  ChevronRight,
} from "lucide-react";

const ICON_MAP = {
  user: User,
  fingerprint: Fingerprint,
  users: Users,
  calendar: Calendar,
  mapPin: MapPin,
  globe: Globe,
  github: GitFork,
  linkedin: Link,
  code: Code,
  atSign: AtSign,
  fileText: FileText,
};

export default function SettingsRow({ icon, label, value, onClick }) {
  const Icon = ICON_MAP[icon] || User;
  const displayValue = value || "Not set";
  const hasValue = !!value;

  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition-colors hover:bg-surface"
    >
      {/* Icon */}
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-surface transition-colors group-hover:bg-accent-soft">
        <Icon className="h-3.5 w-3.5 text-muted transition-colors group-hover:text-accent-deep" />
      </span>

      {/* Label + value */}
      <div className="min-w-0 flex-1">
        <p className="font-sans text-[13px] font-medium text-ink">
          {label}
        </p>
        <p
          className={`mt-0.5 truncate text-[11px] ${
            hasValue ? "text-muted" : "italic text-faint"
          }`}
        >
          {displayValue}
        </p>
      </div>

      {/* Arrow */}
      <ChevronRight className="h-4 w-4 shrink-0 text-faint transition-colors group-hover:text-ink" />
    </button>
  );
}
