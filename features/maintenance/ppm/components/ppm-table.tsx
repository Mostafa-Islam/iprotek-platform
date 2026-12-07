"use client";
/**
 * File: features/maintenance/ppm/components/ppm-table.tsx
 * Purpose: PPM plan list — filter bar (search, status incl. Ended, building, PM category, frequency) above
 *          the shared DataTable: plan number, title + PM category, location / assets, frequency,
 *          next due (Overdue / This week), assigned to (staff or skill), status, view + ⋯ actions.
 *          The rows are already limited to the user's data scope by the API.
 *          compact = asset detail page: no filter bar.
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { CalendarClock, Eye, Search } from "lucide-react";
import Badge from "@/components/ui/badge";
import DataTable from "@/components/ui/data-table/data-table";
import ColumnHeader from "@/components/ui/data-table/column-header";
import { columnHelper } from "@/components/ui/data-table/features";
import FilterSelect from "@/components/ui/filter-select";
import { inputClass } from "@/components/ui/form/field";
import { avatarColor, formatDate, initials } from "@/lib/format";
import { cn } from "@/lib/utils";
import { FREQUENCY_FILTER_OPTIONS, PPM_STATUS_LABEL, PPM_STATUS_OPTIONS, PPM_STATUS_TONE, shownStatus } from "../tones";
import type { PpmFormOptions, PpmPermissions, PpmPlan } from "../types";
import PpmRowActions from "./ppm-row-actions";

const col = columnHelper<PpmPlan>();

type PpmTableProps = {
    data: PpmPlan[];
    today: string;
    can: PpmPermissions;
    options?: PpmFormOptions; // given → Edit in the ⋯ menu
    compact?: boolean;
};

type Filters = { search: string; status: string; buildingId: string; categoryId: string; frequencyUnit: string };

export default function PpmTable({ data, today, can, options, compact = false }: PpmTableProps) {
    const noFilters: Filters = { search: "", status: "", buildingId: "", categoryId: "", frequencyUnit: "" };
    const [filters, setFilters] = useState<Filters>(noFilters);

    // Filter options from the rows themselves
    const buildingOptions = useMemo(() => unique(data.map((p) => ({ value: p.buildingId, label: p.buildingName }))), [data]);
    const categoryOptions = useMemo(() => unique(data.map((p) => ({ value: p.categoryId, label: p.categoryName }))), [data]);

    const filtered = useMemo(() => {
        const text = filters.search.trim().toLowerCase();
        return data.filter(
            (p) =>
                (!filters.status || shownStatus(p) === filters.status) &&
                (!filters.buildingId || p.buildingId === filters.buildingId) &&
                (!filters.categoryId || p.categoryId === filters.categoryId) &&
                (!filters.frequencyUnit || p.frequencyUnit === filters.frequencyUnit) &&
                (!text || p.title.toLowerCase().includes(text) || p.planNumber.toLowerCase().includes(text))
        );
    }, [data, filters]);

    const columns = useMemo(
        () =>
            col.columns([
                // PPM-0001 → detail page
                col.accessor("planNumber", {
                    header: ({ column }) => <ColumnHeader column={column} title="Plan" />,
                    cell: ({ row }) => (
                        <Link href={`/ppm/${row.original.id}`} className="font-mono font-semibold text-primary-600 hover:underline">
                            {row.original.planNumber}
                        </Link>
                    ),
                    meta: { className: "w-28" },
                }),

                // Title + PM category
                col.accessor("title", {
                    header: ({ column }) => <ColumnHeader column={column} title="Title" />,
                    cell: ({ row }) => (
                        <div className="max-w-72">
                            <p className="truncate font-semibold text-ink">{row.original.title}</p>
                            <Badge tone={row.original.categoryColor}>{row.original.categoryName}</Badge>
                        </div>
                    ),
                }),

                // Building, then level • unit and the number of assets
                col.accessor((p) => [p.buildingName, p.levelName, p.unitNumber].filter(Boolean).join(" "), {
                    id: "location",
                    header: () => <span>Location</span>,
                    cell: ({ row }) => {
                        const p = row.original;
                        return (
                            <div>
                                <p className="font-medium text-ink">{p.buildingName}</p>
                                <p className="text-caption text-ink-3">
                                    {[p.levelName, p.unitNumber].filter(Boolean).join(" • ") || "Whole building"}
                                    {p.assets.length > 0 && ` • ${p.assets.length === 1 ? p.assets[0].assetCode : `${p.assets.length} assets`}`}
                                </p>
                            </div>
                        );
                    },
                    enableSorting: false,
                }),

                col.accessor("frequencyLabel", {
                    header: () => <span>Frequency</span>,
                    cell: ({ row }) => <span className="text-small">{row.original.frequencyLabel}</span>,
                    enableSorting: false,
                    meta: { className: "w-36" },
                }),

                // Earliest open work order or the next due date
                col.accessor((p) => p.upcomingDue ?? "9999", {
                    id: "nextDue",
                    header: ({ column }) => <ColumnHeader column={column} title="Next Due" />,
                    cell: ({ row }) => {
                        const p = row.original;
                        return (
                            <div>
                                <p className="text-small">{p.upcomingDue ? formatDate(p.upcomingDue) : "-"}</p>
                                {p.overdue && <Badge tone="danger">Overdue</Badge>}
                                {!p.overdue && p.dueThisWeek && <Badge tone="primary">This week</Badge>}
                            </div>
                        );
                    },
                    meta: { className: "w-36" },
                }),

                // Named staff (avatars) or "Skill: HVAC"
                col.accessor((p) => (p.assignmentMode === "SKILL" ? p.skill ?? "" : p.assignees.map((a) => a.name).join(", ")), {
                    id: "assigned",
                    header: () => <span>Assigned</span>,
                    cell: ({ row }) => {
                        const p = row.original;
                        if (p.assignmentMode === "SKILL") return <Badge tone="indigo">Skill: {p.skill}</Badge>;
                        return (
                            <div className="flex -space-x-2 rtl:space-x-reverse" title={p.assignees.map((a) => a.name).join(", ")}>
                                {p.assignees.slice(0, 3).map((a) => (
                                    <span key={a.id} className={cn("grid size-7 place-items-center rounded-full border-2 border-surface text-[10px] font-semibold text-white", avatarColor(a.name))}>
                                        {initials(a.name)}
                                    </span>
                                ))}
                                {p.assignees.length > 3 && <span className="grid size-7 place-items-center rounded-full border-2 border-surface bg-bg text-[10px] font-semibold text-ink-2">+{p.assignees.length - 3}</span>}
                            </div>
                        );
                    },
                    enableSorting: false,
                }),

                col.accessor((p) => shownStatus(p), {
                    id: "status",
                    header: ({ column }) => <ColumnHeader column={column} title="Status" />,
                    cell: ({ getValue }) => (
                        <Badge tone={PPM_STATUS_TONE[getValue()]} dot>
                            {PPM_STATUS_LABEL[getValue()]}
                        </Badge>
                    ),
                    meta: { className: "w-28" },
                }),

                // View + ⋯
                col.display({
                    id: "actions",
                    header: () => <span>Actions</span>,
                    cell: ({ row }) => (
                        <div className="flex items-center gap-1">
                            <Link
                                href={`/ppm/${row.original.id}`}
                                aria-label="View plan"
                                className="grid size-8 place-items-center rounded-control border border-border text-ink-2 hover:bg-primary-50 hover:text-primary-700"
                            >
                                <Eye className="size-4" />
                            </Link>
                            {(can.edit || can.delete) && <PpmRowActions plan={row.original} options={options} today={today} can={can} />}
                        </div>
                    ),
                    meta: { className: "w-24" },
                }),
            ]),
        [options, can, today]
    );

    const table = (
        <DataTable
            columns={columns}
            data={filtered}
            getRowId={(p) => p.id}
            showTips={!compact}
            emptyState={
                <div className="flex flex-col items-center gap-2">
                    <CalendarClock className="size-8 text-ink-3" />
                    <p className="font-medium text-ink">No PPM plans found</p>
                    <p className="text-small">{compact ? "No PPM plans cover this asset yet." : "Try changing the filters or add a plan."}</p>
                </div>
            }
        />
    );

    if (compact) return table;

    const set = <K extends keyof Filters>(key: K, value: Filters[K]) => setFilters((f) => ({ ...f, [key]: value }));
    const active = Object.values(filters).some(Boolean);

    return (
        <>
            {/* ---------- Filter bar ---------- */}
            <div className="mb-4 flex flex-wrap items-center gap-2">
                <div className="relative">
                    <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
                    <input
                        aria-label="Search plans"
                        value={filters.search}
                        onChange={(e) => set("search", e.target.value)}
                        placeholder="Search number or title"
                        className={cn(inputClass, "h-9 w-56 ps-9")}
                    />
                </div>
                <FilterSelect label="Statuses" value={filters.status} options={PPM_STATUS_OPTIONS} onChange={(v) => set("status", v)} />
                <FilterSelect label="Buildings" value={filters.buildingId} options={buildingOptions} onChange={(v) => set("buildingId", v)} />
                <FilterSelect label="Categories" value={filters.categoryId} options={categoryOptions} onChange={(v) => set("categoryId", v)} />
                <FilterSelect label="Frequencies" value={filters.frequencyUnit} options={FREQUENCY_FILTER_OPTIONS} onChange={(v) => set("frequencyUnit", v)} />
                {active && (
                    <button type="button" onClick={() => setFilters(noFilters)} className="h-9 px-2 text-small font-medium text-primary-600 hover:underline">
                        Clear filters
                    </button>
                )}
            </div>

            {/* ---------- Table ---------- */}
            {table}
        </>
    );
}

// One option per value, sorted by label
function unique(list: { value: string; label: string }[]) {
    return [...new Map(list.map((o) => [o.value, o])).values()].sort((a, b) => a.label.localeCompare(b.label));
}
