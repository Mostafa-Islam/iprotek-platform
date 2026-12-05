"use client";
/**
 * File: features/locations/components/levels-table.tsx
 * Purpose: Levels list table — level name, building, units, unit types,
 * occupancy and actions, rendered with the shared DataTable.
 */
import { useMemo } from "react";
import { Layers, MoreHorizontal } from "lucide-react";
import Badge from "@/components/ui/badge";
import DataTable from "@/components/ui/data-table/data-table";
import ColumnHeader from "@/components/ui/data-table/column-header";
import { selectColumn } from "@/components/ui/data-table/select-column";
import { columnHelper } from "@/components/ui/data-table/features";
import { UNIT_TYPE_TONE } from "../tones";
import type { Level } from "../types";

// Typed helper for Level columns
const col = columnHelper<Level>();

type LevelsTableProps = {
    data: Level[];
    buildingOptions: { label: string; value: string }[]; // for the Building filter dropdown
};

export default function LevelsTable({ data, buildingOptions }: LevelsTableProps) {
    // Columns depend on buildingOptions, so build them once with useMemo
    const columns = useMemo(
        () =>
            col.columns([
                // Checkbox
                selectColumn<Level>(),

                // Level name + level ID
                col.accessor("name", {
                    header: ({ column }) => <ColumnHeader column={column} title="Level" />,
                    cell: ({ row }) => (
                        <div className="flex items-center gap-3">
                            <span className="grid size-9 shrink-0 place-items-center rounded-control bg-indigo-soft text-indigo">
                                <Layers className="size-4" />
                            </span>
                            <div>
                                <p className="font-semibold text-ink">{row.original.name}</p>
                                <p className="font-mono text-caption text-ink-3">{row.original.code ?? row.original.id}</p>
                            </div>
                        </div>
                    ),
                    filterFn: "includesString",
                    meta: { filter: "text" },
                }),

                // Building (dropdown filter)
                col.accessor("buildingName", {
                    header: ({ column }) => <ColumnHeader column={column} title="Building" />,
                    cell: ({ getValue }) => <span className="font-medium">{getValue()}</span>,
                    filterFn: "equalsString",
                    meta: { filter: "select", options: buildingOptions },
                }),

                // Units on this level
                col.accessor("units", {
                    header: ({ column }) => <ColumnHeader column={column} title="Units" />,
                    cell: ({ getValue }) => <span className="tabular-nums">{getValue()}</span>,
                    meta: { className: "w-24" },
                }),

                // Unit types present (badges)
                col.accessor("unitTypes", {
                    header: () => <span>Unit Types</span>,
                    cell: ({ getValue }) => (
                        <div className="flex flex-wrap gap-1">
                            {getValue().map((t) => (
                                <Badge key={t} tone={UNIT_TYPE_TONE[t]}>
                                    {t}
                                </Badge>
                            ))}
                        </div>
                    ),
                    enableSorting: false,
                }),

                // Occupancy % (occupied / units on this level)
                col.accessor((l) => (l.units ? Math.round((l.occupiedUnits / l.units) * 100) : 0), {
                    id: "occupancy",
                    header: ({ column }) => <ColumnHeader column={column} title="Occupancy" />,
                    cell: ({ getValue }) => {
                        const pct = getValue();
                        const bar = pct >= 85 ? "bg-success" : pct >= 60 ? "bg-warning" : "bg-danger";
                        return (
                            <div className="w-28">
                                <p className="mb-1 text-small font-medium tabular-nums">{pct}%</p>
                                <div className="h-1.5 rounded-full bg-border">
                                    <div className={`h-full rounded-full ${bar}`} style={{ width: `${pct}%` }} />
                                </div>
                            </div>
                        );
                    },
                    meta: { className: "w-36" },
                }),

                // Actions (menu added later)
                col.display({
                    id: "actions",
                    header: () => <span>Actions</span>,
                    cell: () => (
                        <button type="button" aria-label="More actions" className="grid size-8 place-items-center rounded-control text-ink-2 hover:bg-primary-50">
                            <MoreHorizontal className="size-4" />
                        </button>
                    ),
                    meta: { className: "w-20" },
                }),
            ]),
        [buildingOptions]
    );

    return (
        <DataTable
            columns={columns}
            data={data}
            getRowId={(l) => l.id}
            emptyState={
                <div className="flex flex-col items-center gap-2">
                    <Layers className="size-8 text-ink-3" />
                    <p className="font-medium text-ink">No levels found</p>
                    <p className="text-small">Try changing the filters or add a new level.</p>
                </div>
            }
        />
    );
}