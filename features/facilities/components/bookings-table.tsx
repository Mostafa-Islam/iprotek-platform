"use client";
/**
 * File: features/facilities/components/bookings-table.tsx
 * Purpose: Bookings list (office, Step 37) — the rows of the chosen quick view (filtered by the API) with a filter bar
 *          (search, facility, building, status) above the shared DataTable: when (company time zone), code, facility,
 *          resident + unit, people, status (+ "closure clash", "rules overridden"), ⋯ actions (facilities.approve).
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { CalendarCheck2, Search } from "lucide-react";
import Badge from "@/components/ui/badge";
import DataTable from "@/components/ui/data-table/data-table";
import ColumnHeader from "@/components/ui/data-table/column-header";
import { columnHelper } from "@/components/ui/data-table/features";
import FilterSelect from "@/components/ui/filter-select";
import { inputClass } from "@/components/ui/form/field";
import { useTimeZone } from "@/lib/time-zone";
import { cn } from "@/lib/utils";
import { windowText } from "../slots";
import { BOOKING_STATUS_LABEL, BOOKING_STATUS_OPTIONS, BOOKING_STATUS_TONE } from "../tones";
import type { Booking } from "../types";
import BookingActions from "./booking-actions";

const col = columnHelper<Booking>();

type Filters = { search: string; facilityId: string; buildingId: string; status: string };
const NO_FILTERS: Filters = { search: "", facilityId: "", buildingId: "", status: "" };

type BookingsTableProps = { data: Booking[]; canApprove: boolean; hideFacility?: boolean };

export default function BookingsTable({ data, canApprove, hideFacility }: BookingsTableProps) {
    const tz = useTimeZone();
    const [filters, setFilters] = useState<Filters>(NO_FILTERS);

    const facilities = useMemo(() => [...new Map(data.map((b) => [b.facilityId, b.facilityName])).entries()].map(([value, label]) => ({ value, label })), [data]);
    const buildings = useMemo(() => [...new Map(data.map((b) => [b.buildingId, b.buildingName])).entries()].map(([value, label]) => ({ value, label })), [data]);

    const filtered = useMemo(() => {
        const text = filters.search.trim().toLowerCase();
        return data.filter(
            (b) =>
                (!filters.facilityId || b.facilityId === filters.facilityId) &&
                (!filters.buildingId || b.buildingId === filters.buildingId) &&
                (!filters.status || b.status === filters.status) &&
                (!text || [b.code, b.residentName, b.unitNumber, b.facilityName].some((v) => v.toLowerCase().includes(text)))
        );
    }, [data, filters]);

    const columns = useMemo(
        () =>
            col.columns([
                col.accessor("startsAt", {
                    id: "when",
                    header: ({ column }) => <ColumnHeader column={column} title="When" />,
                    cell: ({ row }) => <p className="min-w-44 font-semibold text-ink">{windowText(row.original.startsAt, row.original.endsAt, tz)}</p>,
                }),

                col.accessor("code", {
                    header: ({ column }) => <ColumnHeader column={column} title="Booking" />,
                    cell: ({ row }) => (
                        <div>
                            <Link href={`/bookings/${row.original.id}`} className="font-mono font-semibold text-primary-600 hover:underline">
                                {row.original.code}
                            </Link>
                            {!hideFacility && (
                                <p className="text-caption text-ink-3">
                                    <Link href={`/facilities/${row.original.facilityId}`} className="hover:underline">
                                        {row.original.facilityName}
                                    </Link>{" "}
                                    · {row.original.buildingName}
                                </p>
                            )}
                        </div>
                    ),
                }),

                col.accessor("residentName", {
                    header: ({ column }) => <ColumnHeader column={column} title="Resident" />,
                    cell: ({ row }) => (
                        <div className="text-small">
                            <p className="text-ink">{row.original.residentName}</p>
                            <p className="text-caption text-ink-3">
                                {row.original.unitNumber}
                                {row.original.source === "OFFICE" && ` · booked by ${row.original.bookedByName}`}
                            </p>
                        </div>
                    ),
                }),

                col.accessor("pax", {
                    header: ({ column }) => <ColumnHeader column={column} title="People" />,
                    cell: ({ getValue }) => <span className="text-small text-ink-2">{getValue()}</span>,
                    meta: { className: "w-20" },
                }),

                col.accessor("status", {
                    header: ({ column }) => <ColumnHeader column={column} title="Status" />,
                    cell: ({ row }) => (
                        <div className="space-y-1">
                            <Badge tone={BOOKING_STATUS_TONE[row.original.status]} dot>
                                {BOOKING_STATUS_LABEL[row.original.status]}
                            </Badge>
                            {row.original.closureFlag && <p className="text-caption font-medium text-danger-ink">Closure clash — decide</p>}
                            {row.original.rulesOverridden && <p className="text-caption text-warning-ink">Rules overridden</p>}
                        </div>
                    ),
                    meta: { className: "w-48" },
                }),

                col.display({
                    id: "actions",
                    header: () => <span className="sr-only">Actions</span>,
                    cell: ({ row }) => (
                        <BookingActions
                            booking={row.original}
                            canApprove={canApprove}
                            variant="menu"
                            summary={`${row.original.residentName} (${row.original.unitNumber}) · ${row.original.facilityName} · ${windowText(row.original.startsAt, row.original.endsAt, tz)}`}
                        />
                    ),
                    meta: { className: "w-14" },
                }),
            ]),
        [tz, canApprove, hideFacility]
    );

    const set = (key: keyof Filters, value: string) => setFilters((f) => ({ ...f, [key]: value }));
    const active = Object.values(filters).some(Boolean);

    return (
        <>
            {/* ---------- Filter bar ---------- */}
            <div className="mb-4 flex flex-wrap items-center gap-2">
                <div className="relative">
                    <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
                    <input aria-label="Search bookings" value={filters.search} onChange={(e) => set("search", e.target.value)} placeholder="Search code, resident, unit" className={cn(inputClass, "h-9 w-60 ps-9")} />
                </div>
                {!hideFacility && <FilterSelect label="Facilities" value={filters.facilityId} options={facilities} onChange={(v) => set("facilityId", v)} />}
                {!hideFacility && <FilterSelect label="Buildings" value={filters.buildingId} options={buildings} onChange={(v) => set("buildingId", v)} />}
                <FilterSelect label="Statuses" value={filters.status} options={BOOKING_STATUS_OPTIONS} onChange={(v) => set("status", v)} />
                {active && (
                    <button type="button" onClick={() => setFilters(NO_FILTERS)} className="h-9 px-2 text-small font-medium text-primary-600 hover:underline">
                        Clear filters
                    </button>
                )}
            </div>

            <DataTable
                columns={columns}
                data={filtered}
                getRowId={(b) => b.id}
                rowClassName={(b) => (b.closureFlag ? "bg-danger-soft/40" : undefined)}
                emptyState={
                    <div className="flex flex-col items-center gap-2">
                        <CalendarCheck2 className="size-8 text-ink-3" />
                        <p className="font-medium text-ink">No bookings here</p>
                        <p className="text-small">Residents book from their portal; the office can book for them with “Book for a resident”.</p>
                    </div>
                }
            />
        </>
    );
}
