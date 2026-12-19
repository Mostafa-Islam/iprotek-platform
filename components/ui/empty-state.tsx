/**
 * File: components/ui/empty-state.tsx
 * Purpose: Friendly "nothing here yet" box — icon, title, description and optional action.
 * Used for empty tabs, empty lists and "coming soon" sections.
 */
import type { LucideIcon } from "lucide-react";
import { Tx } from "@/i18n/tx";

type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
};

export default function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-card border border-dashed border-border-strong bg-surface px-6 py-14 text-center">
      <span className="mb-3 grid size-12 place-items-center rounded-full bg-primary-50 text-primary-600">
        <Icon className="size-6" />
      </span>
      <p className="font-semibold text-ink"><Tx>{title}</Tx></p>
      {description && <p className="mt-1 max-w-sm text-small text-ink-3"><Tx>{description}</Tx></p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
