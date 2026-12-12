"use client";
/**
 * File: features/maintenance/appointments/components/appointments-table.tsx
 * Purpose: Appointments list (Step 35) — the rows of the chosen quick view (the API filtered them: to book, today, next
 *          7 days, no access) with a filter bar (search, building, technician) above the shared DataTable:
 *          when (window in the company time zone), work order, unit / building, contact (+ phone for those who book),
 *          technician, status (+ "asked for another time"), ⋯ office actions (work-orders.edit).
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { CalendarDays, Search } from "lucide-react";
import Badge from "@/components/ui/badge";
import DataTable from "@/components/ui/data-table/data-table";
import ColumnHeader from "@/components/ui/data-table/column-header";
import { columnHelper } from "@/components/ui/data-table/features";
import FilterSelect from "@/components/ui/filter-select";
import { inputClass } from "@/components/ui/form/field";
import { formatDate } from "@/lib/format";
import { useTimeZone } from "@/lib/time-zone";
import { cn } from "@/lib/utils";
import { APPOINTMENT_STATUS_LABEL, APPOINTMENT_STATUS_TONE } from "../tones";
import type { Appointment } from "../types";
import { windowText } from "../window";
import VisitActions from "./visit-actions";

const col = columnHelper<Appointment>();

// Filter bar values ("" = all)
type Filters = { search: string; buildingId: string; staffId: string };
const NO_FILTERS: Filters = { search: "", buildingId: "", staffId: "" };

type AppointmentsTableProps = { data: Appointment[]; canEdit: boolean };

export default function AppointmentsTable({ data, canEdit }: AppointmentsTableProps) {
    const tz = useTimeZone();
    const [filters, setFilters] = useState<Filters>(NO_FILTERS);

    // Filter options from the rows themselves (only buildings / technicians that have visits here)
    const buildings = useMemo(() => [...new Map(data.map((a) => [a.buildingId, a.buildingName])).entries()].map(([value, label]) => ({ value, label })), [data]);
    const staff = useMemo(() => [...new Map(data.flatMap((a) => a.assignees.map((s) => [s.id, s.name] as const))).entries()].map(([value, label]) => ({ value, label })), [data]);

    // Rows after the filter bar
    const filtered = useMemo(() => {
        const text = filters.search.trim().toLowerCase();
        return data.filter(
            (a) =>
                (!filters.buildingId || a.buildingId === filters.buildingId) &&
                (!filters.staffId || a.assignees.some((s) => s.id === filters.staffId)) &&
                (!text || [a.woNumber, a.workOrderTitle, a.unitNumber, a.contactName ?? ""].some((t) => t.toLowerCase().includes(text)))
        );
    }, [data, filters]);

    const columns = useMemo(
        () =>
            col.columns([
                // When: the window, or the work's due date while there is no time yet
                col.accessor((a) => a.startsAt ?? "", {
                    id: "when",
                    header: ({ column }) => <ColumnHeader column={column} title="When" />,
                    cell: ({ row }) => (
                        <div className="min-w-44">
                            <p className="font-semibold text-ink">{windowText(row.original.startsAt, row.original.endsAt, tz)}</p>
                            {!row.original.startsAt && row.original.dueDate && <p className="text-caption text-ink-3">Work due {formatDate(row.original.dueDate)}</p>}
                        </div>
                    ),
                }),

                col.accessor("woNumber", {
                    header: ({ column }) => <ColumnHeader column={column} title="Work order" />,
                    cell: ({ row }) => (
                        <div className="max-w-64">
                            <Link href={`/work-orders/${row.original.workOrderId}`} className="font-mono font-semibold text-primary-600 hover:underline">
                                {row.original.woNumber}
                            </Link>
                            <p className="truncate text-caption text-ink-3">
                                {row.original.fromPpm ? "PPM · " : ""}
                                {row.original.workOrderTitle}
                            </p>
                        </div>
                    ),
                }),

                col.accessor("unitNumber", {
                    header: ({ column }) => <ColumnHeader column={column} title="Unit" />,
                    cell: ({ row }) => (
                        <div>
                            <Link href={`/locations/units/${row.original.unitId}`} className="font-medium text-ink hover:underline">
                                {row.original.unitNumber}
                            </Link>
                            <p className="text-caption text-ink-3">{row.original.buildingName}</p>
                        </div>
                    ),
                }),

                // Contact + phone (phone only for users who book)
                col.accessor((a) => a.contactName ?? "", {
                    id: "contact",
                    header: () => <span>Contact</span>,
                    cell: ({ row }) => (
                        <div className="text-small">
                            <p className="text-ink">{row.original.contactName ?? "-"}</p>
                            {row.original.contactPhone && (
                                <a href={`tel:${row.original.contactPhone.replace(/\s/g, "")}`} dir="ltr" className="text-caption text-primary-600 hover:underline">
                                    {row.original.contactPhone}
                                </a>
                            )}
                        </div>
                    ),
                    enableSorting: false,
                }),

                col.display({
                    id: "technician",
                    header: () => <span>Technician</span>,
                    cell: ({ row }) => <span className="text-small text-ink-2">{row.original.assignees.map((s) => s.name).join(", ") || row.original.vendorName || "Unassigned"}</span>,
                }),

                col.accessor("status", {
                    header: ({ column }) => <ColumnHeader column={column} title="Status" />,
                    cell: ({ row }) => (
                        <div className="space-y-1">
                            <Badge tone={APPOINTMENT_STATUS_TONE[row.original.status]} dot>
                                {APPOINTMENT_STATUS_LABEL[row.original.status]}
                            </Badge>
                            {row.original.changeRequested && <p className="text-caption text-warning-ink">Resident asked for another time</p>}
                            {row.original.status === "NO_ACCESS" && row.original.outcomeNote && <p className="max-w-48 truncate text-caption text-ink-3">{row.original.outcomeNote}</p>}
                        </div>
                    ),
                    meta: { className: "w-40" },
                }),

                col.display({
                    id: "actions",
                    header: () => <span>Actions</span>,
                    cell: ({ row }) => (canEdit ? <VisitActions appointment={row.original} variant="menu" /> : null),
                    meta: { className: "w-20" },
                }),
            ]),
        [tz, canEdit]
    );

    const active = Object.values(filters).some(Boolean);
    const set = (key: keyof Filters, value: string) => setFilters((f) => ({ ...f, [key]: value }));

    return (
        <>
            {/* ---------- Filter bar ---------- */}
            <div className="mb-4 flex flex-wrap items-center gap-2">
                <div className="relative">
                    <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
                    <input aria-label="Search visits" value={filters.search} onChange={(e) => set("search", e.target.value)} placeholder="Search WO, unit, contact" className={cn(inputClass, "h-9 w-56 ps-9")} />
                </div>
                <FilterSelect label="Buildings" value={filters.buildingId} options={buildings} onChange={(v) => set("buildingId", v)} />
                <FilterSelect label="Technicians" value={filters.staffId} options={staff} onChange={(v) => set("staffId", v)} />
                {active && (
                    <button type="button" onClick={() => setFilters(NO_FILTERS)} className="h-9 px-2 text-small font-medium text-primary-600 hover:underline">
                        Clear filters
                    </button>
                )}
            </div>

            {/* ---------- Table ---------- */}
            <DataTable
                columns={columns}
                data={filtered}
                getRowId={(a) => a.id}
                emptyState={
                    <div className="flex flex-col items-center gap-2">
                        <CalendarDays className="size-8 text-ink-3" />
                        <p className="font-medium text-ink">No visits here</p>
                        <p className="text-small">Visits are booked from a work order in an occupied unit, or made by PPM plans that need a tenant appointment.</p>
                    </div>
                }
            />
        </>
    );
}
