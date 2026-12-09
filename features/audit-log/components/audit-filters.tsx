"use client";
/**
 * File: features/audit-log/components/audit-filters.tsx
 * Purpose: Filter bar of the Audit Log page: date from / to (company time zone), person, actor type, record type,
 *          action and a search box (code like WO-000123, words of the summary or a name).
 *          The filters live in the URL (?from=&to=&…), so the server page reloads the right page and a link can
 *          be shared; changing a filter goes back to page 1.
 */
import { useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { RotateCcw, Search } from "lucide-react";
import FilterSelect from "@/components/ui/filter-select";
import { inputClass } from "@/components/ui/form/field";
import { cn } from "@/lib/utils";
import { ACTION_OPTIONS, ACTOR_TYPE_OPTIONS, entityLabel } from "../labels";
import type { AuditFilterOptions, AuditFilters } from "../types";

type AuditFiltersProps = { filters: AuditFilters; options: AuditFilterOptions };

export default function AuditFiltersBar({ filters, options }: AuditFiltersProps) {
    const router = useRouter();
    const pathname = usePathname();
    const [pending, startTransition] = useTransition();
    // The search box is applied on Enter / the Search button, not on every key
    const [q, setQ] = useState(filters.q ?? "");

    // New URL with one filter changed (page reset to 1)
    const apply = (changes: Partial<AuditFilters>) => {
        const next = { ...filters, ...changes, page: undefined };
        const params = new URLSearchParams();
        for (const [key, value] of Object.entries(next)) if (value) params.set(key, value);
        startTransition(() => router.push(params.size ? `${pathname}?${params.toString()}` : pathname));
    };

    const dateClass = cn(inputClass, "h-9 w-auto");

    return (
        <div className={cn("mb-4 flex flex-wrap items-end gap-3 rounded-card border border-border bg-surface p-4 shadow-card print:hidden", pending && "opacity-70")}>
            {/* ---------- Dates ---------- */}
            <label className="flex flex-col gap-1 text-caption text-ink-3">
                From
                <input type="date" value={filters.from ?? ""} max={filters.to || undefined} onChange={(e) => apply({ from: e.target.value })} className={dateClass} />
            </label>
            <label className="flex flex-col gap-1 text-caption text-ink-3">
                To
                <input type="date" value={filters.to ?? ""} min={filters.from || undefined} onChange={(e) => apply({ to: e.target.value })} className={dateClass} />
            </label>

            {/* ---------- Dropdowns ---------- */}
            <FilterSelect label="People" value={filters.actorId ?? ""} options={options.actors.map((a) => ({ value: a.id, label: a.name }))} onChange={(v) => apply({ actorId: v })} />
            <FilterSelect label="Actor types" value={filters.actorType ?? ""} options={ACTOR_TYPE_OPTIONS} onChange={(v) => apply({ actorType: v })} />
            <FilterSelect label="Records" value={filters.entityType ?? ""} options={options.entityTypes.map((t) => ({ value: t, label: entityLabel(t) }))} onChange={(v) => apply({ entityType: v })} />
            <FilterSelect label="Actions" value={filters.action ?? ""} options={ACTION_OPTIONS} onChange={(v) => apply({ action: v })} />

            {/* ---------- Search ---------- */}
            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    apply({ q: q.trim() });
                }}
                className="flex min-w-60 flex-1 items-center gap-2"
            >
                <div className="relative flex-1">
                    <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
                    <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search code (WO-000123), name or text…" className={cn(inputClass, "h-9 ps-9")} />
                </div>
                <button type="submit" className="h-9 rounded-control border border-border bg-surface px-4 font-medium text-ink-2 hover:bg-bg">
                    Search
                </button>
            </form>

            {/* ---------- Reset ---------- */}
            <button
                type="button"
                onClick={() => {
                    setQ("");
                    startTransition(() => router.push(pathname));
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-control px-3 text-small font-medium text-ink-2 hover:bg-bg"
            >
                <RotateCcw className="size-4" />
                Reset
            </button>
        </div>
    );
}
