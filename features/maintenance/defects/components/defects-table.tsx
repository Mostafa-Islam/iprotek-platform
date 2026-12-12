"use client";
/**
 * File: features/maintenance/defects/components/defects-table.tsx
 * Purpose: Defect list — status chips (several at once), filters (building, contractor, eligibility, severity, overdue only),
 *          search, and the shared DataTable: number, title + category, place, severity, eligibility, contractor + fix-by
 *          date ("N days late" in red when overdue), status (+ the work order it became), reported date, view.
 *          Rows are already limited to the user's scope by the API.
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { Bug, Eye, Search } from "lucide-react";
import Badge from "@/components/ui/badge";
import DataTable from "@/components/ui/data-table/data-table";
import ColumnHeader from "@/components/ui/data-table/column-header";
import { columnHelper } from "@/components/ui/data-table/features";
import FilterSelect from "@/components/ui/filter-select";
import FormattedDate from "@/components/ui/formatted-date";
import { inputClass } from "@/components/ui/form/field";
import { cn } from "@/lib/utils";
import { DEFECT_STATUS_LABEL, DEFECT_STATUS_OPTIONS, DEFECT_STATUS_TONE, ELIGIBILITY_LABEL, ELIGIBILITY_OPTIONS, eligibilityOf, SEVERITY_LABEL, SEVERITY_OPTIONS, SEVERITY_TONE } from "../tones";
import { DEFECT_SEVERITIES, type Defect, type DefectStatus } from "../types";

const col = columnHelper<Defect>();

type Filters = { statuses: DefectStatus[]; buildingId: string; vendorId: string; eligibility: string; severity: string; overdue: boolean; search: string };
const NO_FILTERS: Filters = { statuses: [], buildingId: "", vendorId: "", eligibility: "", severity: "", overdue: false, search: "" };

// Only the statuses that occur get a chip
const ELIGIBILITY_TONE = { eligible: "success", "not-eligible": "neutral", pending: "primary" } as const;

export default function DefectsTable({ data }: { data: Defect[] }) {
    const [filters, setFilters] = useState<Filters>(NO_FILTERS);

    // Filter options from the rows
    const buildingOptions = useMemo(() => unique(data.map((d) => ({ value: d.buildingId, label: d.buildingName }))), [data]);
    const vendorOptions = useMemo(() => unique(data.filter((d) => d.vendorId).map((d) => ({ value: d.vendorId!, label: d.vendorName! }))), [data]);

    const filtered = useMemo(() => {
        const text = filters.search.trim().toLowerCase();
        return data.filter(
            (d) =>
                (!filters.statuses.length || filters.statuses.includes(d.status)) &&
                (!filters.buildingId || d.buildingId === filters.buildingId) &&
                (!filters.vendorId || d.vendorId === filters.vendorId) &&
                (!filters.eligibility || eligibilityOf(d) === filters.eligibility) &&
                (!filters.severity || d.severity === filters.severity) &&
                (!filters.overdue || d.overdue) &&
                (!text || [d.defectNumber, d.title, d.reporterName].some((v) => v.toLowerCase().includes(text)))
        );
    }, [data, filters]);

    const columns = useMemo(
        () =>
            col.columns([
                col.accessor("defectNumber", {
                    header: ({ column }) => <ColumnHeader column={column} title="Number" />,
                    cell: ({ row }) => (
                        <Link href={`/defects/${row.original.id}`} className="font-mono font-semibold text-primary-600 hover:underline">
                            {row.original.defectNumber}
                        </Link>
                    ),
                    meta: { className: "w-32" },
                }),

                col.accessor("title", {
                    header: ({ column }) => <ColumnHeader column={column} title="Defect" />,
                    cell: ({ row }) => (
                        <div className="max-w-72">
                            <p className="truncate font-semibold text-ink">{row.original.title}</p>
                            {row.original.categoryName && <Badge tone={row.original.categoryColor ?? "neutral"}>{row.original.categoryName}</Badge>}
                            {row.original.photoCount > 0 && <span className="ms-2 text-caption text-ink-3">{row.original.photoCount} photo(s)</span>}
                        </div>
                    ),
                }),

                col.accessor((d) => [d.buildingName, d.levelName, d.unitNumber].filter(Boolean).join(" "), {
                    id: "place",
                    header: () => <span>Place</span>,
                    cell: ({ row }) => (
                        <div>
                            <p className="font-medium text-ink">{row.original.buildingName}</p>
                            <p className="text-caption text-ink-3">{[row.original.levelName, row.original.unitNumber].filter(Boolean).join(" • ") || "Whole building"}</p>
                        </div>
                    ),
                    enableSorting: false,
                }),

                col.accessor((d) => DEFECT_SEVERITIES.indexOf(d.severity), {
                    id: "severity",
                    header: ({ column }) => <ColumnHeader column={column} title="Severity" />,
                    cell: ({ row }) => <Badge tone={SEVERITY_TONE[row.original.severity]}>{SEVERITY_LABEL[row.original.severity]}</Badge>,
                    meta: { className: "w-28" },
                }),

                col.accessor((d) => eligibilityOf(d), {
                    id: "eligibility",
                    header: ({ column }) => <ColumnHeader column={column} title="DLP" />,
                    cell: ({ row }) => {
                        const key = eligibilityOf(row.original);
                        return (
                            <div>
                                <Badge tone={ELIGIBILITY_TONE[key]}>{ELIGIBILITY_LABEL[key]}</Badge>
                                {row.original.eligibilityOverridden && <p className="mt-1 text-caption text-warning-ink">Override</p>}
                                {key === "pending" && <p className="mt-1 text-caption text-ink-3">Rule: {row.original.ruleEligible ? "covered" : "not covered"}</p>}
                            </div>
                        );
                    },
                    meta: { className: "w-36" },
                }),

                // Contractor + fix-by date (red when overdue)
                col.accessor("targetDate", {
                    header: ({ column }) => <ColumnHeader column={column} title="Contractor / fix by" />,
                    cell: ({ row }) => {
                        const d = row.original;
                        if (!d.vendorName) return <span className="text-ink-3">-</span>;
                        return (
                            <div className="text-small">
                                <p className="font-medium text-ink">{d.vendorName}</p>
                                {d.targetDate && (
                                    <p className={cn("text-caption", d.overdue ? "font-semibold text-danger-ink" : "text-ink-3")}>
                                        {d.overdue ? "Overdue · " : "Fix by "}
                                        <FormattedDate value={d.targetDate} />
                                    </p>
                                )}
                            </div>
                        );
                    },
                    meta: { className: "w-48" },
                }),

                col.accessor("status", {
                    header: ({ column }) => <ColumnHeader column={column} title="Status" />,
                    cell: ({ row }) => (
                        <div>
                            <Badge tone={DEFECT_STATUS_TONE[row.original.status]} dot>
                                {DEFECT_STATUS_LABEL[row.original.status]}
                            </Badge>
                            {row.original.workOrder && (
                                <p className="mt-1 text-caption text-ink-3">
                                    <span className="font-mono">{row.original.workOrder.woNumber}</span>
                                    {row.original.backCharge && " · back-charge"}
                                </p>
                            )}
                        </div>
                    ),
                    meta: { className: "w-44" },
                }),

                col.accessor("reportedOn", {
                    header: ({ column }) => <ColumnHeader column={column} title="Reported" />,
                    cell: ({ getValue }) => (
                        <span className="text-small">
                            <FormattedDate value={getValue()} />
                        </span>
                    ),
                    meta: { className: "w-32" },
                }),

                col.display({
                    id: "actions",
                    header: () => <span>View</span>,
                    cell: ({ row }) => (
                        <Link
                            href={`/defects/${row.original.id}`}
                            aria-label="View defect"
                            className="grid size-8 place-items-center rounded-control border border-border text-ink-2 hover:bg-primary-50 hover:text-primary-700"
                        >
                            <Eye className="size-4" />
                        </Link>
                    ),
                    meta: { className: "w-16" },
                }),
            ]),
        []
    );

    const set = <K extends keyof Filters>(key: K, value: Filters[K]) => setFilters((f) => ({ ...f, [key]: value }));
    const toggleStatus = (s: DefectStatus) => set("statuses", filters.statuses.includes(s) ? filters.statuses.filter((x) => x !== s) : [...filters.statuses, s]);
    const active = filters.statuses.length > 0 || filters.overdue || !!(filters.buildingId || filters.vendorId || filters.eligibility || filters.severity || filters.search);
    const present = DEFECT_STATUS_OPTIONS.filter((o) => data.some((d) => d.status === o.value));

    return (
        <>
            {/* ---------- Status chips ---------- */}
            <div className="mb-3 flex flex-wrap items-center gap-2">
                {present.map((o) => {
                    const on = filters.statuses.includes(o.value);
                    return (
                        <button
                            key={o.value}
                            type="button"
                            aria-pressed={on}
                            onClick={() => toggleStatus(o.value)}
                            className={cn(
                                "h-8 rounded-full border px-3 text-small font-medium transition-colors",
                                on ? "border-primary-500 bg-primary-50 text-primary-700" : "border-border bg-surface text-ink-2 hover:border-primary-500"
                            )}
                        >
                            {o.label} ({data.filter((d) => d.status === o.value).length})
                        </button>
                    );
                })}
            </div>

            {/* ---------- Filter bar ---------- */}
            <div className="mb-4 flex flex-wrap items-center gap-2">
                <div className="relative">
                    <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
                    <input
                        aria-label="Search defects"
                        value={filters.search}
                        onChange={(e) => set("search", e.target.value)}
                        placeholder="Search number, title, reporter"
                        className={cn(inputClass, "h-9 w-64 ps-9")}
                    />
                </div>
                {buildingOptions.length > 1 && <FilterSelect label="Buildings" value={filters.buildingId} options={buildingOptions} onChange={(v) => set("buildingId", v)} />}
                <FilterSelect label="Contractors" value={filters.vendorId} options={vendorOptions} onChange={(v) => set("vendorId", v)} />
                <FilterSelect label="Eligibility" value={filters.eligibility} options={ELIGIBILITY_OPTIONS} onChange={(v) => set("eligibility", v)} />
                <FilterSelect label="Severities" value={filters.severity} options={SEVERITY_OPTIONS} onChange={(v) => set("severity", v)} />
                <label className="inline-flex h-9 items-center gap-2 rounded-control border border-border bg-surface px-3 text-small font-medium text-ink-2">
                    <input type="checkbox" checked={filters.overdue} onChange={(e) => set("overdue", e.target.checked)} className="size-4 accent-primary-600" />
                    Overdue only
                </label>
                {active && (
                    <button type="button" onClick={() => setFilters(NO_FILTERS)} className="h-9 px-2 text-small font-medium text-primary-600 hover:underline">
                        Clear filters
                    </button>
                )}
            </div>

            <DataTable
                columns={columns}
                data={filtered}
                getRowId={(d) => d.id}
                emptyState={
                    <div className="flex flex-col items-center gap-2">
                        <Bug className="size-8 text-ink-3" />
                        <p className="font-medium text-ink">No defects found</p>
                        <p className="text-small">Try changing the filters, or report a defect found after handover.</p>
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
