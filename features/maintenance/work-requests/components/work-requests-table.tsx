"use client";
/**
 * File: features/maintenance/work-requests/components/work-requests-table.tsx
 * Purpose: Work-request list — status chips (several at once), filters (building, category, priority),
 *          search, and the shared DataTable: number, title + category, requester, location, priority,
 *          status (+ the work order or DLP defect it became), sent date, view. Rows are already limited to the user's
 *          scope by the API (a requester sees only their own → the requester column is hidden).
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { ClipboardList, Eye, Search } from "lucide-react";
import Badge from "@/components/ui/badge";
import DataTable from "@/components/ui/data-table/data-table";
import ColumnHeader from "@/components/ui/data-table/column-header";
import { columnHelper } from "@/components/ui/data-table/features";
import FilterSelect from "@/components/ui/filter-select";
import FormattedDate from "@/components/ui/formatted-date";
import { inputClass } from "@/components/ui/form/field";
import { cn } from "@/lib/utils";
import { WO_PRIORITY_LABEL, WO_PRIORITY_OPTIONS, WO_PRIORITY_TONE, WO_STATUS_LABEL } from "../../work-orders/tones";
import { DEFECT_STATUS_LABEL } from "../../defects/tones";
import { WR_SOURCE_LABEL, WR_STATUS_LABEL, WR_STATUS_OPTIONS, WR_STATUS_TONE } from "../tones";
import type { WorkRequest, WorkRequestStatus } from "../types";
import { Tx, useTr } from "@/i18n/tx";

const col = columnHelper<WorkRequest>();

type Filters = { statuses: WorkRequestStatus[]; buildingId: string; categoryId: string; priority: string; search: string };
const NO_FILTERS: Filters = { statuses: [], buildingId: "", categoryId: "", priority: "", search: "" };

type WorkRequestsTableProps = {
    data: WorkRequest[];
    showRequester: boolean; // reviewers see who sent it; requesters only see their own
};

export default function WorkRequestsTable({ data, showRequester }: WorkRequestsTableProps) {
    const tr = useTr();
    const [filters, setFilters] = useState<Filters>(NO_FILTERS);

    // Filter options from the rows
    const buildingOptions = useMemo(() => unique(data.map((r) => ({ value: r.buildingId, label: r.buildingName }))), [data]);
    const categoryOptions = useMemo(() => unique(data.filter((r) => r.categoryId).map((r) => ({ value: r.categoryId!, label: r.categoryName! }))), [data]);

    const filtered = useMemo(() => {
        const text = filters.search.trim().toLowerCase();
        return data.filter(
            (r) =>
                (!filters.statuses.length || filters.statuses.includes(r.status)) &&
                (!filters.buildingId || r.buildingId === filters.buildingId) &&
                (!filters.categoryId || r.categoryId === filters.categoryId) &&
                (!filters.priority || r.priority === filters.priority) &&
                (!text || [r.title, r.requestNumber, r.requesterName].some((v) => v.toLowerCase().includes(text)))
        );
    }, [data, filters]);

    const columns = useMemo(
        () =>
            col.columns([
                col.accessor("requestNumber", {
                    header: ({ column }) => <ColumnHeader column={column} title="Number" />,
                    cell: ({ row }) => (
                        <Link href={`/work-requests/${row.original.id}`} className="font-mono font-semibold text-primary-600 hover:underline">
                            {row.original.requestNumber}
                        </Link>
                    ),
                    meta: { className: "w-32" },
                }),

                col.accessor("title", {
                    header: ({ column }) => <ColumnHeader column={column} title="Request" />,
                    cell: ({ row }) => (
                        <div className="max-w-72">
                            <p className="truncate font-semibold text-ink">{row.original.title}</p>
                            {row.original.categoryName && <Badge tone={row.original.categoryColor ?? "neutral"}>{row.original.categoryName}</Badge>}
                            {row.original.kind === "ENQUIRY" && <Badge tone="indigo" className="ms-1">Question</Badge>}
                            {WR_SOURCE_LABEL[row.original.source] && <Badge tone="teal" className="ms-1">{WR_SOURCE_LABEL[row.original.source]}</Badge>}
                            {row.original.photoCount > 0 && <span className="ms-2 text-caption text-ink-3"><Tx>{row.original.photoCount} photo(s)</Tx></span>}
                        </div>
                    ),
                }),

                // Only for reviewers
                ...(showRequester
                    ? [
                          col.accessor("requesterName", {
                              header: ({ column }) => <ColumnHeader column={column} title="Requester" />,
                              cell: ({ row }) => (
                                  <div>
                                      <p className="font-medium text-ink">{row.original.requesterName}</p>
                                      <p className="text-caption text-ink-3"><Tx>{row.original.requesterResidentId ? "Resident" : row.original.requesterStaffId ? "Staff" : "Admin"}</Tx></p>
                                  </div>
                              ),
                          }),
                      ]
                    : []),

                col.accessor((r) => [r.buildingName, r.levelName, r.unitNumber].filter(Boolean).join(" "), {
                    id: "location",
                    header: () => <span><Tx>Location</Tx></span>,
                    cell: ({ row }) => (
                        <div>
                            <p className="font-medium text-ink">{row.original.buildingName}</p>
                            <p className="text-caption text-ink-3"><Tx>{[row.original.levelName, row.original.unitNumber].filter(Boolean).join(" • ") || "Whole building"}</Tx></p>
                        </div>
                    ),
                    enableSorting: false,
                }),

                col.accessor((r) => ["LOW", "MEDIUM", "HIGH", "URGENT"].indexOf(r.priority ?? ""), {
                    id: "priority",
                    header: ({ column }) => <ColumnHeader column={column} title="Priority" />,
                    cell: ({ row }) => (row.original.priority ? <Badge tone={WO_PRIORITY_TONE[row.original.priority]}>{WO_PRIORITY_LABEL[row.original.priority]}</Badge> : <span className="text-ink-3">-</span>),
                    meta: { className: "w-28" },
                }),

                // Status + the work order it became
                col.accessor("status", {
                    header: ({ column }) => <ColumnHeader column={column} title="Status" />,
                    cell: ({ row }) => (
                        <div>
                            <Badge tone={WR_STATUS_TONE[row.original.status]} dot>
                                {WR_STATUS_LABEL[row.original.status]}
                            </Badge>
                            {row.original.workOrder && (
                                <p className="mt-1 text-caption text-ink-3">
                                    <span className="font-mono">{row.original.workOrder.woNumber}</span> <Tx>· {WO_STATUS_LABEL[row.original.workOrder.status]}</Tx>
                                </p>
                            )}
                            {row.original.defect && (
                                <p className="mt-1 text-caption text-ink-3">
                                    <span className="font-mono">{row.original.defect.defectNumber}</span> <Tx>· {DEFECT_STATUS_LABEL[row.original.defect.status]}</Tx>
                                </p>
                            )}
                        </div>
                    ),
                    meta: { className: "w-40" },
                }),

                col.accessor("createdAt", {
                    header: ({ column }) => <ColumnHeader column={column} title="Sent" />,
                    cell: ({ getValue }) => (
                        <span className="text-small">
                            <FormattedDate value={getValue()} />
                        </span>
                    ),
                    meta: { className: "w-32" },
                }),

                col.display({
                    id: "actions",
                    header: () => <span><Tx>View</Tx></span>,
                    cell: ({ row }) => (
                        <Link
                            href={`/work-requests/${row.original.id}`}
                            aria-label="View request"
                            className="grid size-8 place-items-center rounded-control border border-border text-ink-2 hover:bg-primary-50 hover:text-primary-700"
                        >
                            <Eye className="size-4" />
                        </Link>
                    ),
                    meta: { className: "w-16" },
                }),
            ]),
        [showRequester]
    );

    const set = <K extends keyof Filters>(key: K, value: Filters[K]) => setFilters((f) => ({ ...f, [key]: value }));
    const toggleStatus = (s: WorkRequestStatus) => set("statuses", filters.statuses.includes(s) ? filters.statuses.filter((x) => x !== s) : [...filters.statuses, s]);
    const active = filters.statuses.length > 0 || !!(filters.buildingId || filters.categoryId || filters.priority || filters.search);

    return (
        <>
            {/* ---------- Status chips ---------- */}
            <div className="mb-3 flex flex-wrap items-center gap-2">
                {WR_STATUS_OPTIONS.map((o) => {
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
                            {o.label} ({data.filter((r) => r.status === o.value).length})
                        </button>
                    );
                })}
            </div>

            {/* ---------- Filter bar ---------- */}
            <div className="mb-4 flex flex-wrap items-center gap-2">
                <div className="relative">
                    <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
                    <input
                        aria-label={tr("Search requests")}
                        value={filters.search}
                        onChange={(e) => set("search", e.target.value)}
                        placeholder={tr(showRequester ? "Search number, title, requester" : "Search number or title")}
                        className={cn(inputClass, "h-9 w-64 ps-9")}
                    />
                </div>
                {buildingOptions.length > 1 && <FilterSelect label="Buildings" value={filters.buildingId} options={buildingOptions} onChange={(v) => set("buildingId", v)} />}
                <FilterSelect label="Categories" value={filters.categoryId} options={categoryOptions} onChange={(v) => set("categoryId", v)} />
                <FilterSelect label="Priorities" value={filters.priority} options={WO_PRIORITY_OPTIONS} onChange={(v) => set("priority", v)} />
                {active && (
                    <button type="button" onClick={() => setFilters(NO_FILTERS)} className="h-9 px-2 text-small font-medium text-primary-600 hover:underline">
                        <Tx>Clear filters</Tx>
                    </button>
                )}
            </div>

            <DataTable
                columns={columns}
                data={filtered}
                getRowId={(r) => r.id}
                emptyState={
                    <div className="flex flex-col items-center gap-2">
                        <ClipboardList className="size-8 text-ink-3" />
                        <p className="font-medium text-ink"><Tx>No requests found</Tx></p>
                        <p className="text-small"><Tx>{showRequester ? "Try changing the filters." : "Send a new request when something needs fixing."}</Tx></p>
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
