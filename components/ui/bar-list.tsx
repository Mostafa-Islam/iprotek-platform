/**
 * File: components/ui/bar-list.tsx
 * Purpose: Simple horizontal bar chart in plain CSS (no chart library): one row per item — label, a bar whose width
 *          is the value's share of the largest value, and the shown value. Works in server components, prints
 *          well and follows RTL (the bar grows from the start side). Values come already formatted ("display").
 */
import { cn } from "@/lib/utils";

export type BarItem = { label: string; value: number; display: string };

type BarListProps = {
    title: string;
    items: BarItem[];
    max?: number; // scale (e.g. 100 for percentages); default = the largest value
    className?: string;
};

export default function BarList({ title, items, max, className }: BarListProps) {
    const top = max ?? Math.max(...items.map((i) => i.value), 0);

    return (
        <section className={cn("break-inside-avoid rounded-card border border-border bg-surface p-5 shadow-card", className)}>
            <h3 className="mb-4 font-semibold text-ink">{title}</h3>
            {items.length === 0 ? (
                <p className="text-small text-ink-3">No data for this period.</p>
            ) : (
                <ul className="space-y-2.5">
                    {items.map((item) => (
                        <li key={item.label} className="grid grid-cols-[minmax(6rem,10rem)_1fr_auto] items-center gap-3 text-small">
                            <span className="truncate text-ink-2" title={item.label}>
                                {item.label}
                            </span>
                            {/* Track + bar (width = share of the largest value) */}
                            <span className="h-2.5 overflow-hidden rounded-full bg-bg">
                                <span className="block h-full rounded-full bg-primary-500" style={{ width: `${top > 0 ? Math.max((item.value / top) * 100, item.value > 0 ? 2 : 0) : 0}%` }} />
                            </span>
                            <span className="min-w-12 text-end font-medium text-ink tabular-nums">{item.display}</span>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
