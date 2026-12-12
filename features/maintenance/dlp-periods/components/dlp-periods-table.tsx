"use client";
/**
 * File: features/maintenance/dlp-periods/components/dlp-periods-table.tsx
 * Purpose: DLP period list — filters (building, contractor, state, search) and the shared DataTable: code, building +
 *          coverage, contractor, handover → end date with "days left", state badge (ending soon = warning, ended but not
 *          closed = danger), open / total defects, ⋯ actions. Rows are already limited to the user's scope by the API.
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, ShieldCheck } from "lucide-react";
import Badge from "@/components/ui/badge";
import DataTable from "@/components/ui/data-table/data-table";
import ColumnHeader from "@/components/ui/data-table/column-header";
import { columnHelper } from "@/components/ui/data-table/features";
import FilterSelect from "@/components/ui/filter-select";
import FormattedDate from "@/components/ui/formatted-date";
import { inputClass } from "@/components/ui/form/field";
import { cn } from "@/lib/utils";
import { coverageText, daysLeftText, DLP_STATE_LABEL, DLP_STATE_OPTIONS, DLP_STATE_TONE } from "../tones";
import type { DlpPeriod, DlpPeriodFormOptions, DlpPeriodPermissions } from "../types";
import DlpPeriodRowActions from "./dlp-period-row-actions";

const col = columnHelper<DlpPeriod>();

type Filters = { buildingId: string; vendorId: string; state: string; search: string };
const NO_FILTERS: Filters = { buildingId: "", vendorId: "", state: "", search: "" };

type DlpPeriodsTableProps = { data: DlpPeriod[]; options?: DlpPeriodFormOptions; can: DlpPeriodPermissions; showDefects: boolean };

export default function DlpPeriodsTable({ data, options, can, showDefects }: DlpPeriodsTableProps) {
    const [filters, setFilters] = useState<Filters>(NO_FILTERS);

    // Filter options from the rows
    const buildingOptions = useMemo(() => unique(data.map((p) => ({ value: p.buildingId, label: `${p.buildingCode} — ${p.buildingName}` }))), [data]);
    const vendorOptions = useMemo(() => unique(data.map((p) => ({ value: p.vendorId, label: p.vendorName }))), [data]);

    const filtered = useMemo(() => {
        const text = filters.search.trim().toLowerCase();
        return data.filter(
            (p) =>
                (!filters.buildingId || p.buildingId === filters.buildingId) &&
                (!filters.vendorId || p.vendorId === filters.vendorId) &&
                (!filters.state || p.dlpState === filters.state) &&
                (!text || [p.code, p.contractRef ?? "", p.buildingName, p.vendorName].some((v) => v.toLowerCase().includes(text)))
        );
    }, [data, filters]);

    const columns = useMemo(
        () =>
            col.columns([
                col.accessor("code", {
                    header: ({ column }) => <ColumnHeader column={column} title="Code" />,
                    cell: ({ row }) => (
                        <Link href={`/dlp-periods/${row.original.id}`} className="font-mono font-semibold text-primary-600 hover:underline">
                            {row.original.code}
                        </Link>
                    ),
                    meta: { className: "w-28" },
                }),

                col.accessor("buildingName", {
                    header: ({ column }) => <ColumnHeader column={column} title="Building" />,
                    cell: ({ row }) => (
                        <div>
                            <p className="font-medium text-ink">{row.original.buildingName}</p>
                            <p className="text-caption text-ink-3">{coverageText(row.original)}</p>
                        </div>
                    ),
                }),

                col.accessor("vendorName", {
                    header: ({ column }) => <ColumnHeader column={column} title="Contractor" />,
                    cell: ({ row }) => (
                        <div>
                            <p className="font-medium text-ink">{row.original.vendorName}</p>
                            {row.original.contractRef && <p className="text-caption text-ink-3">{row.original.contractRef}</p>}
                        </div>
                    ),
                }),

                col.accessor("endDate", {
                    header: ({ column }) => <ColumnHeader column={column} title="Handover → End" />,
                    cell: ({ row }) => (
                        <div className="text-small">
                            <p>
                                <FormattedDate value={row.original.handoverDate} /> → <span className="font-medium text-ink"><FormattedDate value={row.original.endDate} /></span>
                            </p>
                            <p className={cn("text-caption", row.original.dlpAlert ? "font-medium text-warning-ink" : "text-ink-3")}>{daysLeftText(row.original)}</p>
                        </div>
                    ),
                    meta: { className: "w-56" },
                }),

                col.accessor("dlpState", {
                    header: ({ column }) => <ColumnHeader column={column} title="State" />,
                    cell: ({ getValue }) => (
                        <Badge tone={DLP_STATE_TONE[getValue()]} dot>
                            {DLP_STATE_LABEL[getValue()]}
                        </Badge>
                    ),
                    meta: { className: "w-36" },
                }),

                col.accessor("openDefects", {
                    header: ({ column }) => <ColumnHeader column={column} title="Defects" />,
                    cell: ({ row }) => (
                        <span className="text-small">
                            <span className={cn("font-semibold", row.original.openDefects ? "text-ink" : "text-ink-3")}>{row.original.openDefects}</span>
                            <span className="text-ink-3"> open / {row.original.defectCount}</span>
                        </span>
                    ),
                    meta: { className: "w-28" },
                }),

                col.display({
                    id: "actions",
                    header: () => <span className="sr-only">Actions</span>,
                    cell: ({ row }) => <DlpPeriodRowActions period={row.original} options={options} can={can} showDefects={showDefects} />,
                    meta: { className: "w-14" },
                }),
            ]),
        [options, can, showDefects]
    );

    const set = <K extends keyof Filters>(key: K, value: Filters[K]) => setFilters((f) => ({ ...f, [key]: value }));
    const active = !!(filters.buildingId || filters.vendorId || filters.state || filters.search);

    return (
        <>
            {/* ---------- Filter bar ---------- */}
            <div className="mb-4 flex flex-wrap items-center gap-2">
                <div className="relative">
                    <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
                    <input
                        aria-label="Search DLP periods"
                        value={filters.search}
                        onChange={(e) => set("search", e.target.value)}
                        placeholder="Search code, reference, building, contractor"
                        className={cn(inputClass, "h-9 w-72 ps-9")}
                    />
                </div>
                <FilterSelect label="Buildings" value={filters.buildingId} options={buildingOptions} onChange={(v) => set("buildingId", v)} />
                <FilterSelect label="Contractors" value={filters.vendorId} options={vendorOptions} onChange={(v) => set("vendorId", v)} />
                <FilterSelect label="States" value={filters.state} options={DLP_STATE_OPTIONS} onChange={(v) => set("state", v)} />
                {active && (
                    <button type="button" onClick={() => setFilters(NO_FILTERS)} className="h-9 px-2 text-small font-medium text-primary-600 hover:underline">
                        Clear filters
                    </button>
                )}
            </div>

            <DataTable
                columns={columns}
                data={filtered}
                getRowId={(p) => p.id}
                rowClassName={(p) => (p.dlpAlert === "ended" ? "bg-danger-soft/40" : undefined)}
                emptyState={
                    <div className="flex flex-col items-center gap-2">
                        <ShieldCheck className="size-8 text-ink-3" />
                        <p className="font-medium text-ink">No DLP periods</p>
                        <p className="text-small">Add the contractor&apos;s Defect Liability Period after a building&apos;s handover.</p>
                    </div>
                }
            />
        </>
    );
}

// One option per value, sorted by label
function unique(list: { value: string; label: string }[]) {
    return [...new Map(list.map((o) => [o.value, o])).values()].sort((a, b) => a.label.localeCompare(b.label));
}
