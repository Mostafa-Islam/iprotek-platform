"use client";
/**
 * File: features/facilities/components/facilities-table.tsx
 * Purpose: Facilities list — filters (building, kind, status, search) and the shared DataTable: main photo / icon + name,
 *          building and common area, how it is booked (exclusive / shared places, slots / free times), approval, fee,
 *          bookings waiting / coming up, status, ⋯ actions. Rows are already limited to the user's scope by the API.
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { Dumbbell, Search } from "lucide-react";
import Badge from "@/components/ui/badge";
import DataTable from "@/components/ui/data-table/data-table";
import ColumnHeader from "@/components/ui/data-table/column-header";
import { columnHelper } from "@/components/ui/data-table/features";
import FilterSelect from "@/components/ui/filter-select";
import { inputClass } from "@/components/ui/form/field";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { facilityPhotoUrl } from "../paths";
import { durationText, KIND_ICON, KIND_LABEL, KIND_OPTIONS } from "../tones";
import type { Facility, FacilityFormOptions, FacilityPermissions } from "../types";
import FacilityRowActions from "./facility-row-actions";

const col = columnHelper<Facility>();

type Filters = { buildingId: string; kind: string; status: string; search: string };
const NO_FILTERS: Filters = { buildingId: "", kind: "", status: "", search: "" };
const STATUS_OPTIONS = [
    { value: "ACTIVE", label: "Active" },
    { value: "INACTIVE", label: "Inactive" },
];

type FacilitiesTableProps = { data: Facility[]; options?: FacilityFormOptions; can: FacilityPermissions };

export default function FacilitiesTable({ data, options, can }: FacilitiesTableProps) {
    const [filters, setFilters] = useState<Filters>(NO_FILTERS);
    const buildingOptions = useMemo(() => [...new Map(data.map((f) => [f.buildingId, `${f.buildingCode} — ${f.buildingName}`])).entries()].map(([value, label]) => ({ value, label })), [data]);

    const filtered = useMemo(() => {
        const text = filters.search.trim().toLowerCase();
        return data.filter(
            (f) =>
                (!filters.buildingId || f.buildingId === filters.buildingId) &&
                (!filters.kind || f.kind === filters.kind) &&
                (!filters.status || f.status === filters.status) &&
                (!text || [f.code, f.name, f.nameAr ?? "", f.buildingName, f.unitNumber ?? ""].some((v) => v.toLowerCase().includes(text)))
        );
    }, [data, filters]);

    const columns = useMemo(
        () =>
            col.columns([
                col.accessor("name", {
                    header: ({ column }) => <ColumnHeader column={column} title="Facility" />,
                    cell: ({ row }) => <FacilityName facility={row.original} />,
                }),

                col.accessor("buildingName", {
                    header: ({ column }) => <ColumnHeader column={column} title="Where" />,
                    cell: ({ row }) => (
                        <div>
                            <p className="font-medium text-ink">{row.original.buildingName}</p>
                            <p className="text-caption text-ink-3">{[row.original.levelName, row.original.unitNumber].filter(Boolean).join(" · ") || "Building space"}</p>
                        </div>
                    ),
                }),

                col.accessor("capacity", {
                    header: ({ column }) => <ColumnHeader column={column} title="Booking" />,
                    cell: ({ row }) => {
                        const f = row.original;
                        return (
                            <div className="text-small">
                                <p className="text-ink">{f.capacity <= 1 ? "Exclusive" : `Shared · ${f.capacity} places`}</p>
                                <p className="text-caption text-ink-3">{f.mode === "SLOTS" && f.slotMinutes ? `${durationText(f.slotMinutes)} slots` : "Free times"} · max {durationText(f.maxMinutes)}</p>
                            </div>
                        );
                    },
                    meta: { className: "w-44" },
                }),

                col.accessor("requiresApproval", {
                    header: () => <span>Approval / fee</span>,
                    cell: ({ row }) => (
                        <div className="space-y-1 text-small">
                            {row.original.requiresApproval ? <Badge tone="warning">Needs approval</Badge> : <span className="text-ink-3">Instant</span>}
                            {row.original.fee !== undefined && <p className="text-caption text-ink-2">{formatMoney(row.original.fee)}</p>}
                        </div>
                    ),
                    enableSorting: false,
                    meta: { className: "w-36" },
                }),

                col.accessor("toApprove", {
                    header: ({ column }) => <ColumnHeader column={column} title="Bookings" />,
                    cell: ({ row }) => (
                        <Link href={`/bookings?facilityId=${row.original.id}`} className="text-small hover:underline">
                            <span className={cn("font-semibold", row.original.toApprove ? "text-warning-ink" : "text-ink-3")}>{row.original.toApprove} to approve</span>
                            <span className="block text-caption text-ink-3">{row.original.upcoming} coming up</span>
                        </Link>
                    ),
                    meta: { className: "w-32" },
                }),

                col.accessor("status", {
                    header: ({ column }) => <ColumnHeader column={column} title="Status" />,
                    cell: ({ getValue }) => (
                        <Badge tone={getValue() === "ACTIVE" ? "success" : "neutral"} dot>
                            {getValue() === "ACTIVE" ? "Active" : "Inactive"}
                        </Badge>
                    ),
                    meta: { className: "w-28" },
                }),

                col.display({
                    id: "actions",
                    header: () => <span className="sr-only">Actions</span>,
                    cell: ({ row }) => <FacilityRowActions facility={row.original} options={options} can={can} />,
                    meta: { className: "w-14" },
                }),
            ]),
        [options, can]
    );

    const set = <K extends keyof Filters>(key: K, value: Filters[K]) => setFilters((f) => ({ ...f, [key]: value }));
    const active = Object.values(filters).some(Boolean);

    return (
        <>
            {/* ---------- Filter bar ---------- */}
            <div className="mb-4 flex flex-wrap items-center gap-2">
                <div className="relative">
                    <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
                    <input aria-label="Search facilities" value={filters.search} onChange={(e) => set("search", e.target.value)} placeholder="Search name, code, building" className={cn(inputClass, "h-9 w-64 ps-9")} />
                </div>
                <FilterSelect label="Buildings" value={filters.buildingId} options={buildingOptions} onChange={(v) => set("buildingId", v)} />
                <FilterSelect label="Kinds" value={filters.kind} options={KIND_OPTIONS} onChange={(v) => set("kind", v)} />
                <FilterSelect label="Statuses" value={filters.status} options={STATUS_OPTIONS} onChange={(v) => set("status", v)} />
                {active && (
                    <button type="button" onClick={() => setFilters(NO_FILTERS)} className="h-9 px-2 text-small font-medium text-primary-600 hover:underline">
                        Clear filters
                    </button>
                )}
            </div>

            <DataTable
                columns={columns}
                data={filtered}
                getRowId={(f) => f.id}
                emptyState={
                    <div className="flex flex-col items-center gap-2">
                        <Dumbbell className="size-8 text-ink-3" />
                        <p className="font-medium text-ink">No facilities</p>
                        <p className="text-small">Add the gym, pool, BBQ area or function hall residents can book.</p>
                    </div>
                }
            />
        </>
    );
}

// Main photo (or the kind's icon) + name, code and kind
function FacilityName({ facility: f }: { facility: Facility }) {
    const Icon = KIND_ICON[f.kind];
    return (
        <div className="flex items-center gap-3">
            {f.mainPhotoId ? (
                // eslint-disable-next-line @next/next/no-img-element -- stored photo through the file proxy (no Next image optimiser)
                <img src={facilityPhotoUrl(f.id, f.mainPhotoId)} alt="" loading="lazy" className="size-10 shrink-0 rounded-control border border-border object-cover" />
            ) : (
                <span className="grid size-10 shrink-0 place-items-center rounded-control bg-primary-50 text-primary-600">
                    <Icon className="size-5" />
                </span>
            )}
            <div className="min-w-0">
                <Link href={`/facilities/${f.id}`} className="font-semibold text-ink hover:text-primary-600 hover:underline">
                    {f.name}
                </Link>
                <p className="text-caption text-ink-3">
                    <span className="font-mono">{f.code}</span> · {KIND_LABEL[f.kind]}
                </p>
            </div>
        </div>
    );
}
