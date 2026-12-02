"use client";
/**
 * File: components/ui/tabs.tsx
 * Purpose: Simple underline tabs. Each tab has a label (+ optional count) and its content.
 * Content can be built on the server and passed in.
 */
import { useState } from "react";
import { cn } from "@/lib/utils";

export type TabItem = {
  id: string;
  label: string;
  count?: number;             // shown as "Label (12)"
  content: React.ReactNode;   // what to show when the tab is active
};

export default function Tabs({ items }: { items: TabItem[] }) {
  // First tab is open by default
  const [active, setActive] = useState(items[0]?.id);
  const current = items.find((t) => t.id === active);

  return (
    <div>
      {/* Tab buttons */}
      <div role="tablist" className="mb-5 flex gap-2 overflow-x-auto border-b border-border">
        {items.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={t.id === active}
            onClick={() => setActive(t.id)}
            className={cn(
              "-mb-px border-b-2 px-4 pb-3 font-medium whitespace-nowrap transition-colors",
              t.id === active ? "border-primary-600 text-primary-600" : "border-transparent text-ink-2 hover:text-ink"
            )}
          >
            {t.label}
            {t.count !== undefined && ` (${t.count})`}
          </button>
        ))}
      </div>

      {/* Active tab content */}
      <div role="tabpanel">{current?.content}</div>
    </div>
  );
}
