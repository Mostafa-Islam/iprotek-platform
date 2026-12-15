"use client";
/**
 * File: features/leasing/components/enquiry-board.tsx
 * Purpose: The leasing pipeline (Step 38b): one column per open stage (New · Viewing · Offered) with a card per enquiry
 *          (code, prospect, building + units, budget, officer, viewings / offers), and the latest won / lost below.
 *          Filters (search, building, source, officer) narrow the cards the API sent (already in the user's scope).
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { CalendarCheck, FileSignature, Search, UserRoundSearch } from "lucide-react";
import Badge from "@/components/ui/badge";
import EmptyState from "@/components/ui/empty-state";
import FilterSelect from "@/components/ui/filter-select";
import { inputClass } from "@/components/ui/form/field";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ENQUIRY_STATUS_LABEL, ENQUIRY_STATUS_TONE, SOURCE_LABEL, SOURCE_OPTIONS } from "../tones";
import type { Enquiry, EnquiryStatus } from "../types";

const COLUMNS: EnquiryStatus[] = ["NEW", "VIEWING", "OFFERED"];
const CLOSED_SHOWN = 8; // latest won / lost cards under the board (the API sends the newest first)

type Filters = { search: string; buildingId: string; source: string; officer: string };
const NO_FILTERS: Filters = { search: "", buildingId: "", source: "", officer: "" };

export default function EnquiryBoard({ data }: { data: Enquiry[] }) {
    const [filters, setFilters] = useState<Filters>(NO_FILTERS);

    const buildings = useMemo(() => [...new Map(data.map((e) => [e.buildingId, `${e.buildingCode} · ${e.buildingName}`])).entries()].map(([value, label]) => ({ value, label })), [data]);
    const officers = useMemo(() => [...new Map(data.filter((e) => e.assignedToId).map((e) => [e.assignedToId!, e.assignedToName ?? ""])).entries()].map(([value, label]) => ({ value, label })), [data]);

    const shown = useMemo(() => {
        const text = filters.search.trim().toLowerCase();
        return data.filter(
            (e) =>
                (!filters.buildingId || e.buildingId === filters.buildingId) &&
                (!filters.source || e.source === filters.source) &&
                (!filters.officer || e.assignedToId === filters.officer) &&
                (!text || [e.code, e.prospectName, e.prospectPhone, e.agentParty?.name ?? e.agentName ?? "", ...e.units.map((u) => u.number)].some((v) => v.toLowerCase().includes(text)))
        );
    }, [data, filters]);

    const set = (key: keyof Filters, value: string) => setFilters((f) => ({ ...f, [key]: value }));
    const active = Object.values(filters).some(Boolean);
    const closed = shown.filter((e) => e.status === "WON" || e.status === "LOST").slice(0, CLOSED_SHOWN);

    if (!data.length) return <EmptyState icon={UserRoundSearch} title="No enquiries yet" description="Add the first prospect with “New Enquiry”." />;

    return (
        <>
            {/* ---------- Filter bar ---------- */}
            <div className="mb-4 flex flex-wrap items-center gap-2">
                <div className="relative">
                    <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
                    <input aria-label="Search enquiries" value={filters.search} onChange={(e) => set("search", e.target.value)} placeholder="Search code, prospect, unit" className={cn(inputClass, "h-9 w-60 ps-9")} />
                </div>
                <FilterSelect label="Buildings" value={filters.buildingId} options={buildings} onChange={(v) => set("buildingId", v)} />
                <FilterSelect label="Sources" value={filters.source} options={SOURCE_OPTIONS} onChange={(v) => set("source", v)} />
                {officers.length > 0 && <FilterSelect label="Officers" value={filters.officer} options={officers} onChange={(v) => set("officer", v)} />}
                {active && (
                    <button type="button" onClick={() => setFilters(NO_FILTERS)} className="h-9 px-2 text-small font-medium text-primary-600 hover:underline">
                        Clear filters
                    </button>
                )}
            </div>

            {/* ---------- Open stages ---------- */}
            <div className="grid gap-4 lg:grid-cols-3">
                {COLUMNS.map((status) => {
                    const cards = shown.filter((e) => e.status === status);
                    return (
                        <section key={status} aria-label={ENQUIRY_STATUS_LABEL[status]} className="rounded-card border border-border bg-bg/60 p-3">
                            <header className="mb-3 flex items-center justify-between px-1">
                                <Badge tone={ENQUIRY_STATUS_TONE[status]} dot>
                                    {ENQUIRY_STATUS_LABEL[status]}
                                </Badge>
                                <span className="text-caption font-medium text-ink-3">{cards.length}</span>
                            </header>
                            <div className="space-y-3">
                                {cards.map((e) => (
                                    <EnquiryCard key={e.id} enquiry={e} />
                                ))}
                                {!cards.length && <p className="px-1 py-6 text-center text-small text-ink-3">None</p>}
                            </div>
                        </section>
                    );
                })}
            </div>

            {/* ---------- Latest closed ---------- */}
            {closed.length > 0 && (
                <section className="mt-6">
                    <h2 className="mb-3 text-small font-semibold text-ink-2">Latest won / lost</h2>
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                        {closed.map((e) => (
                            <EnquiryCard key={e.id} enquiry={e} />
                        ))}
                    </div>
                </section>
            )}
        </>
    );
}

// One enquiry card (links to the enquiry page)
function EnquiryCard({ enquiry: e }: { enquiry: Enquiry }) {
    return (
        <Link href={`/leasing/enquiries/${e.id}`} className="block rounded-control border border-border bg-surface p-3 shadow-card transition hover:border-primary-100 hover:shadow-pop">
            <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                    <p className="truncate font-semibold text-ink">{e.prospectName}</p>
                    <p className="font-mono text-caption text-ink-3">{e.code}</p>
                </div>
                {(e.status === "WON" || e.status === "LOST") && (
                    <Badge tone={ENQUIRY_STATUS_TONE[e.status]}>{ENQUIRY_STATUS_LABEL[e.status]}</Badge>
                )}
            </div>
            <p className="mt-2 text-small text-ink-2">
                {e.buildingCode}
                {e.units.length > 0 && ` · ${e.units.map((u) => u.number).join(", ")}`}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-ink-3">
                {e.budgetMonthly !== undefined && <span>{formatMoney(e.budgetMonthly)} / month</span>}
                <span>{(e.source === "AGENT" && (e.agentParty?.name ?? e.agentName)) || SOURCE_LABEL[e.source]}</span>
                {e.viewingCount > 0 && (
                    <span className="inline-flex items-center gap-1">
                        <CalendarCheck className="size-3.5" />
                        {e.viewingCount}
                    </span>
                )}
                {e.offerCount > 0 && (
                    <span className="inline-flex items-center gap-1">
                        <FileSignature className="size-3.5" />
                        {e.offerCount}
                    </span>
                )}
            </div>
            {e.assignedToName && <p className="mt-2 text-caption text-ink-3">Officer: {e.assignedToName}</p>}
        </Link>
    );
}
