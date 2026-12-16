"use client";
/**
 * File: features/email-log/components/email-filters.tsx
 * Purpose: Filter bar of the Email log (Step 41): dates (company time zone), kind, status, and a search in the subject and the
 *          address. The filters live in the URL, like the audit log; changing one goes back to page 1.
 */
import { useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { RotateCcw, Search } from "lucide-react";
import FilterSelect from "@/components/ui/filter-select";
import { inputClass } from "@/components/ui/form/field";
import { cn } from "@/lib/utils";
import { EMAIL_STATUS_OPTIONS, EMAIL_TYPE_OPTIONS, type EmailFilters } from "../types";

export default function EmailFiltersBar({ filters }: { filters: EmailFilters }) {
    const router = useRouter();
    const pathname = usePathname();
    const [pending, startTransition] = useTransition();
    // Applied on Enter / the Search button, not on every key
    const [q, setQ] = useState(filters.q ?? "");

    // New URL with one filter changed (page reset to 1)
    const apply = (changes: Partial<EmailFilters>) => {
        const params = new URLSearchParams();
        for (const [key, value] of Object.entries({ ...filters, ...changes, page: undefined })) if (value) params.set(key, value);
        startTransition(() => router.push(params.size ? `${pathname}?${params.toString()}` : pathname));
    };

    const dateClass = cn(inputClass, "h-9 w-auto");

    return (
        <div className={cn("mb-4 flex flex-wrap items-end gap-3 rounded-card border border-border bg-surface p-4 shadow-card", pending && "opacity-70")}>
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
            <FilterSelect label="Emails" value={filters.type ?? ""} options={EMAIL_TYPE_OPTIONS} onChange={(v) => apply({ type: v })} />
            <FilterSelect label="Statuses" value={filters.status ?? ""} options={EMAIL_STATUS_OPTIONS} onChange={(v) => apply({ status: v })} />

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
                    <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" placeholder="Search subject or address…" className={cn(inputClass, "h-9 ps-9")} />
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
