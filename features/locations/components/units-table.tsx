"use client";
/**
 * File: features/locations/components/units-table.tsx
 * Purpose: Units list with two tabs — "Units" and "Other Areas" (common areas).
 * Shows unit, building/level, type, size, occupancy, leasable, status and actions.
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { DoorOpen, Eye, MoreHorizontal } from "lucide-react";
import Badge from "@/components/ui/badge";
import DataTable from "@/components/ui/data-table/data-table";
import ColumnHeader from "@/components/ui/data-table/column-header";
import { selectColumn } from "@/components/ui/data-table/select-column";
import { columnHelper } from "@/components/ui/data-table/features";
import { cn } from "@/lib/utils";
import { UNIT_TYPE_OPTIONS, UNIT_TYPE_TONE } from "../tones";
import type { Unit } from "../types";

// Typed helper for Unit columns
const col = columnHelper<Unit>();

// Dropdown options for the filter row
const OCCUPANCY_OPTIONS = [
    { label: "Occupied", value: "occupied" },
    { label: "Vacant", value: "vacant" },
];
const YES_NO_OPTIONS = [
    { label: "Yes", value: "Yes" },
    { label: "No", value: "No" },
];
const STATUS_OPTIONS = [
    { label: "Active", value: "active" },
    { label: "Inactive", value: "inactive" },
];

type UnitsTableProps = {
    data: Unit[];
    buildingOptions: { label: string; value: string }[];
};

export default function UnitsTable({ data, buildingOptions }: UnitsTableProps) {
    // Active tab: real units or common areas
    const [tab, setTab] = useState<"unit" | "area">("unit");

    // Split the data once per tab
    const units = useMemo(() => data.filter((u) => u.category === "unit"), [data]);
    const areas = useMemo(() => data.filter((u) => u.category === "area"), [data]);

    // Column definitions (depend on buildingOptions)
    const columns = useMemo(
        () =>
            col.columns([
                // Checkbox
                selectColumn<Unit>(),

                // Unit ID / name
                col.accessor("name", {
                    header: ({ column }) => <ColumnHeader column={column} title="Unit" />,
                    cell: ({ row }) => (
                        <div>
                            <p className="font-semibold text-ink">{row.original.name}</p>
                            {row.original.category === "area" && <p className="font-mono text-caption text-ink-3">{row.original.code ?? row.original.id}</p>}
                        </div>
                    ),
                    filterFn: "includesString",
                    meta: { filter: "text", className: "w-40" },
                }),

                // Building + level under it (filters by building)
                col.accessor("buildingName", {
                    header: ({ column }) => <ColumnHeader column={column} title="Building" />,
                    cell: ({ row }) => (
                        <div>
                            <p className="font-medium">{row.original.buildingName}</p>
                            <p className="text-caption text-ink-3">{row.original.levelName}</p>
                        </div>
                    ),
                    filterFn: "equalsString",
                    meta: { filter: "select", options: buildingOptions },
                }),

                // Unit type badge
                col.accessor("type", {
                    header: ({ column }) => <ColumnHeader column={column} title="Type" />,
                    cell: ({ getValue }) => <Badge tone={UNIT_TYPE_TONE[getValue()]}>{getValue()}</Badge>,
                    filterFn: "equalsString",
                    meta: { filter: "select", options: UNIT_TYPE_OPTIONS, className: "w-36" },
                }),

                // Size in m²
                col.accessor("areaSqm", {
                    header: ({ column }) => <ColumnHeader column={column} title="Area" />,
                    cell: ({ getValue }) => <span className="tabular-nums">{getValue()} m²</span>,
                    meta: { className: "w-24" },
                }),

                // Occupied / Vacant
                col.accessor("occupancy", {
                    header: ({ column }) => <ColumnHeader column={column} title="Occupancy" />,
                    cell: ({ getValue }) =>
                        getValue() === "occupied" ? <Badge tone="primary">Occupied</Badge> : <Badge tone="warning">Vacant</Badge>,
                    filterFn: "equalsString",
                    meta: { filter: "select", options: OCCUPANCY_OPTIONS, className: "w-32" },
                }),

                // Leasable shown as Yes / No (string so the dropdown filter works)
                col.accessor((u) => (u.leasable ? "Yes" : "No"), {
                    id: "leasable",
                    header: ({ column }) => <ColumnHeader column={column} title="Leasable" />,
                    cell: ({ getValue }) => <span>{getValue()}</span>,
                    filterFn: "equalsString",
                    meta: { filter: "select", options: YES_NO_OPTIONS, className: "w-28" },
                }),

                // Status
                col.accessor("status", {
                    header: ({ column }) => <ColumnHeader column={column} title="Status" />,
                    cell: ({ getValue }) =>
                        getValue() === "active" ? (
                            <Badge tone="success" dot>Active</Badge>
                        ) : (
                            <Badge tone="neutral" dot>Inactive</Badge>
                        ),
                    filterFn: "equalsString",
                    meta: { filter: "select", options: STATUS_OPTIONS, className: "w-32" },
                }),

                // Actions: view + more (menu later)
                col.display({
                    id: "actions",
                    header: () => <span>Actions</span>,
                    cell: ({ row }) => (
                        <div className="flex items-center gap-1">
                            <Link
                                href={`/locations/units/${row.original.id}`}
                                aria-label="View unit"
                                className="grid size-8 place-items-center rounded-control border border-border text-ink-2 hover:bg-primary-50 hover:text-primary-700"
                            >
                                <Eye className="size-4" />
                            </Link>
                            <button type="button" aria-label="More actions" className="grid size-8 place-items-center rounded-control text-ink-2 hover:bg-primary-50">
                                <MoreHorizontal className="size-4" />
                            </button>
                        </div>
                    ),
                    meta: { className: "w-24" },
                }),
            ]),
        [buildingOptions]
    );

    // Tab button style
    const tabClass = (active: boolean) =>
        cn(
            "-mb-px border-b-2 px-4 pb-3 font-medium transition-colors",
            active ? "border-primary-600 text-primary-600" : "border-transparent text-ink-2 hover:text-ink"
        );

    return (
        <>
            {/* ---------- Tabs ---------- */}
            <div className="mb-5 flex gap-2 border-b border-border">
                <button type="button" className={tabClass(tab === "unit")} onClick={() => setTab("unit")}>
                    Units ({units.length})
                </button>
                <button type="button" className={tabClass(tab === "area")} onClick={() => setTab("area")}>
                    Other Areas ({areas.length})
                </button>
            </div>

            {/* ---------- Table — "key" resets filters/page when switching tabs ---------- */}
            <DataTable
                key={tab}
                columns={columns}
                data={tab === "unit" ? units : areas}
                getRowId={(u) => u.id}
                emptyState={
                    <div className="flex flex-col items-center gap-2">
                        <DoorOpen className="size-8 text-ink-3" />
                        <p className="font-medium text-ink">No units found</p>
                        <p className="text-small">Try changing the filters or add a new unit.</p>
                    </div>
                }
            />
        </>
    );
}