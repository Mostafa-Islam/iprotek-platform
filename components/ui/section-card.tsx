/**
 * File: components/ui/section-card.tsx
 * Purpose: White card with an icon header (title + subtitle), plus InfoGrid / InfoItem
 * for "label → value" details. Used on detail pages (Building, Unit…).
 */
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type SectionCardProps = {
  icon: LucideIcon;
  title: string;
  description?: React.ReactNode; // text, or text with a <FormattedDate>
  className?: string;
  children: React.ReactNode;
};

// Card with header bar
export default function SectionCard({ icon: Icon, title, description, className, children }: SectionCardProps) {
  return (
    <section className={cn("overflow-hidden rounded-card border border-border bg-surface shadow-card", className)}>
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-border bg-primary-50/50 px-5 py-4">
        <span className="grid size-9 place-items-center rounded-control bg-primary-600 text-white">
          <Icon className="size-4" />
        </span>
        <div>
          <h2 className="font-semibold text-ink">{title}</h2>
          {description && <p className="text-caption text-ink-3">{description}</p>}
        </div>
      </div>

      {/* Body */}
      <div className="p-5">{children}</div>
    </section>
  );
}

// Two-column grid of InfoItems
export function InfoGrid({ children }: { children: React.ReactNode }) {
  return <dl className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">{children}</dl>;
}

// One "label: value" pair ("-" when empty)
export function InfoItem({ label, value }: { label: string; value?: React.ReactNode }) {
  return (
    <div>
      <dt className="text-caption text-ink-3">{label}</dt>
      <dd className="mt-1 font-medium text-ink">{value ?? "-"}</dd>
    </div>
  );
}
