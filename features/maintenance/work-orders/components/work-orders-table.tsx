"use client";
/**
 * File: features/maintenance/work-orders/components/work-orders-table.tsx
 * Purpose: Work-order list — filter bar (status chips, priority, category, building, assignee, vendor, source
 *          (manual / PPM), search, "My work orders") above the shared DataTable: priority, WO number (+ "PPM"), title + category,
 *          assignee avatars, location, due date (red "Overdue"), status (+ the open tenant visit, Step 35), view + ⋯ actions.
 *          The rows are already limited to the user's data scope by the API.
 *          compact = asset detail page: no filter bar.
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { Eye, Search, Truck, Wrench } from "lucide-react";
import Badge from "@/components/ui/badge";
import DataTable from "@/components/ui/data-table/data-table";
import ColumnHeader from "@/components/ui/data-table/column-header";
import { columnHelper } from "@/components/ui/data-table/features";
import FilterSelect from "@/components/ui/filter-select";
import { inputClass } from "@/components/ui/form/field";
import { avatarColor, formatDate, initials } from "@/lib/format";
import { useTimeZone } from "@/lib/time-zone";
import { APPOINTMENT_STATUS_LABEL, APPOINTMENT_STATUS_TONE } from "../../appointments/tones";
import { windowText } from "../../appointments/window";
import { cn } from "@/lib/utils";
import { WO_PRIORITY_LABEL, WO_PRIORITY_OPTIONS, WO_PRIORITY_TONE, WO_STATUS_LABEL, WO_STATUS_OPTIONS, WO_STATUS_TONE } from "../tones";
import type { WorkOrder, WorkOrderFormOptions, WorkOrderPermissions, WorkOrderStatus } from "../types";
import WorkOrderRowActions from "./work-order-row-actions";

const col = columnHelper<WorkOrder>();

type WorkOrdersTableProps = {
    data: WorkOrder[];
    can: WorkOrderPermissions;
    options?: WorkOrderFormOptions; // given → ⋯ menu (edit needs the form lists)
    myStaffId?: string | null;      // given → "My work orders" toggle
    initialAssignee?: string;       // /work-orders?assignee=<staff id> (from the Staff page)
    initialVendor?: string;         // /work-orders?vendor=<vendor id> (from the Vendors page)
    compact?: boolean;
};

// Filter values ("" = all); statuses = chips (empty = all)
type Filters = { statuses: WorkOrderStatus[]; priority: string; categoryId: string; buildingId: string; assigneeId: string; vendorId: string; source: string; search: string; mine: boolean };

// Made by hand or by a PPM plan
const SOURCE_OPTIONS = [
    { value: "manual", label: "Manual" },
    { value: "ppm", label: "PPM plans" },
];

export default function WorkOrdersTable({ data, can, options, myStaffId, initialAssignee = "", initialVendor = "", compact = false }: WorkOrdersTableProps) {
    const noFilters: Filters = { statuses: [], priority: "", categoryId: "", buildingId: "", assigneeId: "", vendorId: "", source: "", search: "", mine: false };
    const [filters, setFilters] = useState<Filters>({ ...noFilters, assigneeId: initialAssignee, vendorId: initialVendor });
    const tz = useTimeZone(); // visit windows in the company time zone

    // Filter options from the rows themselves
    const categoryOptions = useMemo(() => unique(data.filter((w) => w.categoryId).map((w) => ({ value: w.categoryId!, label: w.categoryName! }))), [data]);
    const buildingOptions = useMemo(() => unique(data.map((w) => ({ value: w.buildingId, label: w.buildingName }))), [data]);
    const assigneeOptions = useMemo(() => unique(data.flatMap((w) => w.assignees.map((a) => ({ value: a.id, label: a.name })))), [data]);
    const vendorOptions = useMemo(() => unique(data.filter((w) => w.vendor).map((w) => ({ value: w.vendor!.id, label: w.vendor!.name }))), [data]);

    // Rows after the filter bar
    const filtered = useMemo(() => {
        const text = filters.search.trim().toLowerCase();
        return data.filter(
            (w) =>
                (!filters.statuses.length || filters.statuses.includes(w.status)) &&
                (!filters.priority || w.priority === filters.priority) &&
                (!filters.categoryId || w.categoryId === filters.categoryId) &&
                (!filters.buildingId || w.buildingId === filters.buildingId) &&
                (!filters.assigneeId || w.assignees.some((a) => a.id === filters.assigneeId)) &&
                (!filters.vendorId || w.vendor?.id === filters.vendorId) &&
                (!filters.source || (filters.source === "ppm") === !!w.ppmPlan) &&
                (!filters.mine || (!!myStaffId && w.assignees.some((a) => a.id === myStaffId))) &&
                (!text || w.title.toLowerCase().includes(text) || w.woNumber.toLowerCase().includes(text))
        );
    }, [data, filters, myStaffId]);

    // Columns depend on the form lists / permissions passed to the ⋯ menu
    const columns = useMemo(
        () =>
            col.columns([
                // Priority (empty when the setting made it optional)
                col.accessor((w) => ["LOW", "MEDIUM", "HIGH", "URGENT"].indexOf(w.priority ?? ""), {
                    id: "priority",
                    header: ({ column }) => <ColumnHeader column={column} title="Priority" />,
                    cell: ({ row }) => (row.original.priority ? <Badge tone={WO_PRIORITY_TONE[row.original.priority]}>{WO_PRIORITY_LABEL[row.original.priority]}</Badge> : <span className="text-ink-3">-</span>),
                    meta: { className: "w-28" },
                }),

                // WO-000001 → detail page
                col.accessor("woNumber", {
                    header: ({ column }) => <ColumnHeader column={column} title="Number" />,
                    cell: ({ row }) => (
                        <div>
                            <Link href={`/work-orders/${row.original.id}`} className="font-mono font-semibold text-primary-600 hover:underline">
                                {row.original.woNumber}
                            </Link>
                            {/* Made by a PPM plan */}
                            {row.original.ppmPlan && (
                                <p title={`From PPM plan ${row.original.ppmPlan.planNumber}`}>
                                    <Badge tone="teal">PPM</Badge>
                                </p>
                            )}
                        </div>
                    ),
                    meta: { className: "w-32" },
                }),

                // Title + category
                col.accessor("title", {
                    header: ({ column }) => <ColumnHeader column={column} title="Work Order" />,
                    cell: ({ row }) => (
                        <div className="max-w-72">
                            <p className="truncate font-semibold text-ink">{row.original.title}</p>
                            {row.original.categoryName && <Badge tone={row.original.categoryColor ?? "neutral"}>{row.original.categoryName}</Badge>}
                        </div>
                    ),
                }),

                // Up to 3 avatars + "+N", and the vendor (external contractor) under them
                col.accessor((w) => [...w.assignees.map((a) => a.name), w.vendor?.name].filter(Boolean).join(", "), {
                    id: "assignees",
                    header: () => <span>Assignees</span>,
                    cell: ({ row }) => {
                        const list = row.original.assignees;
                        const vendor = row.original.vendor && (
                            <p className="mt-1 flex max-w-44 items-center gap-1 truncate text-caption text-ink-2" title={`Vendor: ${row.original.vendor.name}`}>
                                <Truck className="size-3.5 shrink-0 text-ink-3" />
                                {row.original.vendor.name}
                            </p>
                        );
                        if (!list.length) return vendor ?? <span className="text-small text-ink-3">Unassigned</span>;
                        return (
                            <div>
                                <div className="flex -space-x-2 rtl:space-x-reverse" title={list.map((a) => a.name).join(", ")}>
                                    {list.slice(0, 3).map((a) => (
                                        <span key={a.id} className={cn("grid size-7 place-items-center rounded-full border-2 border-surface text-[10px] font-semibold text-white", avatarColor(a.name))}>
                                            {initials(a.name)}
                                        </span>
                                    ))}
                                    {list.length > 3 && <span className="grid size-7 place-items-center rounded-full border-2 border-surface bg-bg text-[10px] font-semibold text-ink-2">+{list.length - 3}</span>}
                                </div>
                                {vendor}
                            </div>
                        );
                    },
                    enableSorting: false,
                }),

                // Building, then level • unit / asset
                col.accessor((w) => [w.buildingName, w.levelName, w.unitNumber, w.assetCode].filter(Boolean).join(" "), {
                    id: "location",
                    header: () => <span>Location</span>,
                    cell: ({ row }) => (
                        <div>
                            <p className="font-medium text-ink">{row.original.buildingName}</p>
                            <p className="text-caption text-ink-3">
                                {[row.original.levelName, row.original.unitNumber].filter(Boolean).join(" • ") || "Whole building"}
                                {row.original.assetCode && <span className="font-mono"> • {row.original.assetCode}</span>}
                                {row.original.ppmAssets.length > 0 && <span> • {row.original.ppmAssets.length} assets</span>}
                            </p>
                        </div>
                    ),
                    enableSorting: false,
                }),

                // Due date, red "Overdue" when late (computed by the API)
                col.accessor((w) => w.dueDate ?? "9999", {
                    id: "dueDate",
                    header: ({ column }) => <ColumnHeader column={column} title="Due" />,
                    cell: ({ row }) =>
                        row.original.dueDate ? (
                            <div>
                                <p className={cn("text-small", row.original.overdue && "font-semibold text-danger-ink")}>{formatDate(row.original.dueDate)}</p>
                                {row.original.overdue && <Badge tone="danger">Overdue</Badge>}
                            </div>
                        ) : (
                            <span className="text-ink-3">-</span>
                        ),
                    meta: { className: "w-32" },
                }),

                // Status + the open tenant visit (Step 35): "Visit: To book" / the booked window
                col.accessor("status", {
                    header: ({ column }) => <ColumnHeader column={column} title="Status" />,
                    cell: ({ row }) => (
                        <div className="space-y-1">
                            <Badge tone={WO_STATUS_TONE[row.original.status]} dot>
                                {WO_STATUS_LABEL[row.original.status]}
                            </Badge>
                            {row.original.visit && (
                                <p className="text-caption" title={windowText(row.original.visit.startsAt, row.original.visit.endsAt, tz)}>
                                    <Badge tone={row.original.visit.changeRequested ? "warning" : APPOINTMENT_STATUS_TONE[row.original.visit.status]}>
                                        Visit: {row.original.visit.changeRequested ? "new time asked" : APPOINTMENT_STATUS_LABEL[row.original.visit.status].toLowerCase()}
                                    </Badge>
                                </p>
                            )}
                        </div>
                    ),
                    meta: { className: "w-40" },
                }),

                // View + ⋯ (only with the form lists)
                col.display({
                    id: "actions",
                    header: () => <span>Actions</span>,
                    cell: ({ row }) => (
                        <div className="flex items-center gap-1">
                            <Link
                                href={`/work-orders/${row.original.id}`}
                                aria-label="View work order"
                                className="grid size-8 place-items-center rounded-control border border-border text-ink-2 hover:bg-primary-50 hover:text-primary-700"
                            >
                                <Eye className="size-4" />
                            </Link>
                            {options && (can.edit || can.delete) && <WorkOrderRowActions workOrder={row.original} options={options} can={can} />}
                        </div>
                    ),
                    meta: { className: "w-24" },
                }),
            ]),
        [options, can, tz]
    );

    const table = (
        <DataTable
            columns={columns}
            data={filtered}
            getRowId={(w) => w.id}
            showTips={!compact}
            emptyState={
                <div className="flex flex-col items-center gap-2">
                    <Wrench className="size-8 text-ink-3" />
                    <p className="font-medium text-ink">No work orders found</p>
                    <p className="text-small">{compact ? "No work orders for this asset yet." : "Try changing the filters or add a work order."}</p>
                </div>
            }
        />
    );

    // Asset page: just the table
    if (compact) return table;

    const set = <K extends keyof Filters>(key: K, value: Filters[K]) => setFilters((f) => ({ ...f, [key]: value }));
    const toggleStatus = (s: WorkOrderStatus) => set("statuses", filters.statuses.includes(s) ? filters.statuses.filter((x) => x !== s) : [...filters.statuses, s]);
    const active = filters.statuses.length > 0 || !!(filters.priority || filters.categoryId || filters.buildingId || filters.assigneeId || filters.vendorId || filters.source || filters.search || filters.mine);

    return (
        <>
            {/* ---------- Status chips (several at once) ---------- */}
            <div className="mb-3 flex flex-wrap items-center gap-2">
                {WO_STATUS_OPTIONS.map((o) => {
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
                            {o.label} ({data.filter((w) => w.status === o.value).length})
                        </button>
                    );
                })}
            </div>

            {/* ---------- Filter bar ---------- */}
            <div className="mb-4 flex flex-wrap items-center gap-2">
                <div className="relative">
                    <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
                    <input
                        aria-label="Search work orders"
                        value={filters.search}
                        onChange={(e) => set("search", e.target.value)}
                        placeholder="Search number or title"
                        className={cn(inputClass, "h-9 w-56 ps-9")}
                    />
                </div>
                <FilterSelect label="Priorities" value={filters.priority} options={WO_PRIORITY_OPTIONS} onChange={(v) => set("priority", v)} />
                <FilterSelect label="Categories" value={filters.categoryId} options={categoryOptions} onChange={(v) => set("categoryId", v)} />
                <FilterSelect label="Buildings" value={filters.buildingId} options={buildingOptions} onChange={(v) => set("buildingId", v)} />
                <FilterSelect label="Assignees" value={filters.assigneeId} options={assigneeOptions} onChange={(v) => set("assigneeId", v)} />
                {vendorOptions.length > 0 && <FilterSelect label="Vendors" value={filters.vendorId} options={vendorOptions} onChange={(v) => set("vendorId", v)} />}
                <FilterSelect label="Sources" value={filters.source} options={SOURCE_OPTIONS} onChange={(v) => set("source", v)} />
                {/* Only for logins that belong to a staff member */}
                {myStaffId && (
                    <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-control border border-border bg-surface px-3 text-small font-medium text-ink-2">
                        <input type="checkbox" className="size-4 accent-primary-600" checked={filters.mine} onChange={(e) => set("mine", e.target.checked)} />
                        My work orders
                    </label>
                )}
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
