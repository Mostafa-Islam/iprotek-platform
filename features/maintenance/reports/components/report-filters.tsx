"use client";
/**
 * File: features/maintenance/reports/components/report-filters.tsx
 * Purpose: Filter bar of one report: date range (company time zone; quick ranges 7 / 30 / 90 days, this month,
 *          this year), and the report's own filters from filters-config.ts (building, category, status, technician,
 *          month / week). The filters live in the URL → the server page recomputes the report, links can be shared.
 *          Not printed (the print header lists the filters instead).
 */
import { useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import FilterSelect from "@/components/ui/filter-select";
import { inputClass } from "@/components/ui/form/field";
import { cn } from "@/lib/utils";
import { REPORT_FILTERS } from "../filters-config";
import type { ReportFilters, ReportFormOptions, ReportKey } from "../types";

type ReportFiltersProps = {
    reportKey: ReportKey;
    filters: ReportFilters;
    options: ReportFormOptions;
    today: string; // company "today" (YYYY-MM-DD), from the server → no hydration mismatch
};

// "YYYY-MM-DD" + n days
function addDays(iso: string, n: number) {
    const d = new Date(`${iso}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
}

export default function ReportFiltersBar({ reportKey, filters, options, today }: ReportFiltersProps) {
    const router = useRouter();
    const pathname = usePathname();
    const [pending, startTransition] = useTransition();
    const config = REPORT_FILTERS[reportKey];

    // New URL with some filters changed
    const apply = (changes: Partial<ReportFilters>) => {
        const params = new URLSearchParams();
        for (const [key, value] of Object.entries({ ...filters, ...changes })) if (value) params.set(key, value);
        startTransition(() => router.push(`${pathname}?${params.toString()}`));
    };

    // Quick ranges (all end today)
    const presets = [
        { label: "7 days", from: addDays(today, -6) },
        { label: "30 days", from: addDays(today, -29) },
        { label: "90 days", from: addDays(today, -89) },
        { label: "This month", from: `${today.slice(0, 7)}-01` },
        { label: "This year", from: `${today.slice(0, 4)}-01-01` },
    ];
    const dateClass = cn(inputClass, "h-9 w-auto");
    const categories = options.categories.filter((c) => c.type === config.categoryType);

    return (
        <div className={cn("mb-6 space-y-3 rounded-card border border-border bg-surface p-4 shadow-card print:hidden", pending && "opacity-70")}>
            {/* ---------- Dates ---------- */}
            <div className="flex flex-wrap items-end gap-3">
                <span className="self-center text-small font-medium text-ink-2">{config.dateHint}</span>
                <label className="flex flex-col gap-1 text-caption text-ink-3">
                    From
                    <input type="date" required value={filters.from} max={filters.to} onChange={(e) => e.target.value && apply({ from: e.target.value })} className={dateClass} />
                </label>
                <label className="flex flex-col gap-1 text-caption text-ink-3">
                    To
                    <input type="date" required value={filters.to} min={filters.from} onChange={(e) => e.target.value && apply({ to: e.target.value })} className={dateClass} />
                </label>
                <div className="flex flex-wrap gap-1.5">
                    {presets.map((p) => {
                        const active = filters.from === p.from && filters.to === today;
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
            </div>

            {/* ---------- The report's own filters ---------- */}
            <div className="flex flex-wrap items-center gap-3">
                {config.building && (
                    <FilterSelect label="Buildings" value={filters.buildingId ?? ""} options={options.buildings.map((b) => ({ value: b.id, label: `${b.code} · ${b.name}` }))} onChange={(v) => apply({ buildingId: v })} />
                )}
                {config.categoryType && <FilterSelect label="Categories" value={filters.categoryId ?? ""} options={categories.map((c) => ({ value: c.id, label: c.name }))} onChange={(v) => apply({ categoryId: v })} />}
                {config.statuses && <FilterSelect label="Statuses" value={filters.status ?? ""} options={config.statuses} onChange={(v) => apply({ status: v })} />}
                {config.technician && (
                    <FilterSelect label="Technicians" value={filters.staffId ?? ""} options={options.technicians.map((t) => ({ value: t.id, label: `${t.name} (${t.employeeId})` }))} onChange={(v) => apply({ staffId: v })} />
                )}
                {config.contractor && (
                    <FilterSelect label="Contractors" value={filters.vendorId ?? ""} options={options.contractors.map((c) => ({ value: c.id, label: c.name }))} onChange={(v) => apply({ vendorId: v })} />
                )}
                {config.period && (
                    <select aria-label="Group by" value={filters.period ?? "month"} onChange={(e) => apply({ period: e.target.value as "week" | "month" })} className={cn(inputClass, "h-9 w-auto")}>
                        <option value="month">Per month</option>
                        <option value="week">Per week</option>
                    </select>
                )}
            </div>
        </div>
    );
}
