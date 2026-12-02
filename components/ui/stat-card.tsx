/**
 * File: components/ui/stat-card.tsx
 * Purpose: Tinted summary card (HRMS style) — colored icon, label, big number, caption.
 * Used at the top of dashboards and detail pages.
 */
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

// Color sets: soft gradient background, border, solid icon box, caption color
const TONES = {
  primary: { card: "from-primary-50 border-primary-100", icon: "bg-primary-600", caption: "text-primary-700" },
  success: { card: "from-success-soft border-success-line", icon: "bg-success", caption: "text-success-ink" },
  warning: { card: "from-warning-soft border-warning-line", icon: "bg-warning", caption: "text-warning-ink" },
  danger: { card: "from-danger-soft border-danger-line", icon: "bg-danger", caption: "text-danger-ink" },
  purple: { card: "from-purple-soft border-purple-soft", icon: "bg-purple", caption: "text-purple" },
  indigo: { card: "from-indigo-soft border-indigo-soft", icon: "bg-indigo", caption: "text-indigo" },
  teal: { card: "from-teal-soft border-teal-soft", icon: "bg-teal", caption: "text-teal" },
} as const;

type StatCardProps = {
  icon: LucideIcon;
  label: string;
  value: React.ReactNode;   // big number / text
  caption?: string;         // small line under the number
  tone?: keyof typeof TONES;
};

export default function StatCard({ icon: Icon, label, value, caption, tone = "primary" }: StatCardProps) {
  const t = TONES[tone];

  return (
    <div className={cn("rounded-card border bg-linear-to-br to-surface p-5 shadow-card", t.card)}>
      {/* Icon + label */}
      <div className="flex items-center gap-3">
        <span className={cn("grid size-9 place-items-center rounded-control text-white", t.icon)}>
          <Icon className="size-5" />
        </span>
        <p className="font-semibold text-ink-2">{label}</p>
      </div>

      {/* Main value */}
      <p className="mt-4 text-[30px] leading-tight font-extrabold tracking-tight tabular-nums text-ink">{value}</p>

      {/* Caption */}
      {caption && <p className={cn("mt-1 text-caption font-medium", t.caption)}>{caption}</p>}
    </div>
  );
}
