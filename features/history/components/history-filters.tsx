"use client";
/**
 * File: features/history/components/history-filters.tsx
 * Purpose: Filter bar of the History tab: period (From / To in the company time zone, quick ranges 3 / 12 months,
 *          2 / 5 years — at most 5 years), event type and status. The filters live in the URL (?tab=history&hfrom=…)
 *          → the server page asks the API again, links can be shared, the other URL params of the page are kept.
 *          Not printed (the print header says the period).
 */
import { useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import FilterSelect from "@/components/ui/filter-select";
import { inputClass } from "@/components/ui/form/field";
import { cn } from "@/lib/utils";
import { HISTORY_STATUS_OPTIONS, HISTORY_TYPE_OPTIONS } from "../labels";
import { HISTORY_PARAM, periodStart } from "../params";

type HistoryFiltersProps = {
    from: string; // the period the API used (its default when the URL has none)
    to: string;
    type: string; // "" = all
    status: string;
    today: string; // company "today" (YYYY-MM-DD), from the server → no hydration mismatch
};

// "YYYY-MM-DD" − n months + 1 day
function monthsBack(to: string, months: number) {
    const d = new Date(`${to}T00:00:00Z`);
    d.setUTCMonth(d.getUTCMonth() - months);
    d.setUTCDate(d.getUTCDate() + 1);
    return d.toISOString().slice(0, 10);
}

export default function HistoryFiltersBar({ from, to, type, status, today }: HistoryFiltersProps) {
    const router = useRouter();
    const pathname = usePathname();
    const search = useSearchParams();
    const [pending, startTransition] = useTransition();

    // New URL: the page's other params kept, the History tab open, some filters changed ("" = removed)
    const apply = (changes: Partial<Record<keyof typeof HISTORY_PARAM, string>>) => {
        const params = new URLSearchParams(search.toString());
        params.set("tab", "history");
        for (const [key, value] of Object.entries(changes) as [keyof typeof HISTORY_PARAM, string][]) {
            if (value) params.set(HISTORY_PARAM[key], value);
            else params.delete(HISTORY_PARAM[key]);
        }
        startTransition(() => router.replace(`${pathname}?${params.toString()}`, { scroll: false }));
    };

    // Quick ranges (all end today)
    const presets = [
        { label: "3 months", from: monthsBack(today, 3) },
        { label: "12 months", from: periodStart(today, 1) },
        { label: "2 years", from: periodStart(today, 2) },
        { label: "5 years", from: periodStart(today, 5) },
    ];
    const minFrom = periodStart(to, 5); // the API refuses longer periods
    const dateClass = cn(inputClass, "h-9 w-auto");

    return (
        <div className={cn("mb-4 flex flex-wrap items-end gap-3 rounded-card border border-border bg-surface p-4 shadow-card print:hidden", pending && "opacity-70")}>
            {/* ---------- Period ---------- */}
            <label className="flex flex-col gap-1 text-caption text-ink-3">
                From
                <input type="date" value={from} min={minFrom} max={to} onChange={(e) => e.target.value && apply({ from: e.target.value, to })} className={dateClass} />
            </label>
            <label className="flex flex-col gap-1 text-caption text-ink-3">
                To
                <input type="date" value={to} min={from} max={today} onChange={(e) => e.target.value && apply({ from, to: e.target.value })} className={dateClass} />
            </label>
            <div className="flex flex-wrap gap-1.5">
                {presets.map((p) => {
                    const active = from === p.from && to === today;
                    return (
                        <button
                            key={p.label}
                            type="button"
                            onClick={() => apply({ from: p.from, to: today })}
                            className={cn("h-9 rounded-control border px-3 text-small font-medium", active ? "border-primary-500 bg-primary-50 text-primary-700" : "border-border bg-surface text-ink-2 hover:bg-bg")}
                        >
                            {p.label}
                        </button>
                    );
                })}
            </div>

            {/* ---------- Type and status ---------- */}
            <div className="flex flex-wrap items-center gap-3 sm:ms-auto">
                <FilterSelect label="Types" value={type} options={HISTORY_TYPE_OPTIONS} onChange={(v) => apply({ type: v })} />
                <FilterSelect label="Statuses" value={status} options={HISTORY_STATUS_OPTIONS} onChange={(v) => apply({ status: v })} />
            </div>
        </div>
    );
}
