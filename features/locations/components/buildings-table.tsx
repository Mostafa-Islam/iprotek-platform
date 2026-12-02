"use client";
/**
 * File: features/locations/components/buildings-table.tsx
 * Purpose: Buildings list table — defines the columns (ID, building, type, levels,
 * units, occupancy, status, actions) and renders them with the shared DataTable.
 */
import Link from "next/link";
import { Building2, Eye, MoreHorizontal } from "lucide-react";
import Badge from "@/components/ui/badge";
import DataTable from "@/components/ui/data-table/data-table";
import ColumnHeader from "@/components/ui/data-table/column-header";
import { selectColumn } from "@/components/ui/data-table/select-column";
import { columnHelper } from "@/components/ui/data-table/features";
import { BUILDING_TYPE_OPTIONS, BUILDING_TYPE_TONE } from "../tones";
import type { Building } from "../types";

// Dropdown options for the status filter
const STATUS_OPTIONS = [
  { label: "Active", value: "active" },
  { label: "Inactive", value: "inactive" },
];

// Typed helper for Building columns
const col = columnHelper<Building>();

// Column definitions — kept outside the component so they are created once
const columns = col.columns([
  // Checkbox
  selectColumn<Building>(),

  // ID
  col.accessor("id", {
    header: ({ column }) => <ColumnHeader column={column} title="ID" />,
    cell: ({ getValue }) => <span className="font-mono text-small text-ink-2">{getValue()}</span>,
    filterFn: "includesString",
    meta: { filter: "text", className: "w-32" },
  }),

  // Building name + code (filters/sorts by name)
  col.accessor("name", {
    header: ({ column }) => <ColumnHeader column={column} title="Building" />,
    cell: ({ row }) => (
      <div className="flex items-center gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-control bg-primary-50 text-primary-600">
          <Building2 className="size-4" />
        </span>
        <div>
          <p className="font-semibold text-ink">{row.original.name}</p>
          <p className="text-caption text-ink-3">{row.original.code}</p>
        </div>
      </div>
    ),
    filterFn: "includesString",
    meta: { filter: "text" },
  }),

  // Type badge
  col.accessor("type", {
    header: ({ column }) => <ColumnHeader column={column} title="Type" />,
    cell: ({ getValue }) => <Badge tone={BUILDING_TYPE_TONE[getValue()]}>{getValue()}</Badge>,
    filterFn: "equalsString",
    meta: { filter: "select", options: BUILDING_TYPE_OPTIONS, className: "w-36" },
  }),

  // Levels count
  col.accessor("levels", {
    header: ({ column }) => <ColumnHeader column={column} title="Levels" />,
    cell: ({ getValue }) => <span className="tabular-nums">{getValue()}</span>,
    meta: { className: "w-24" },
  }),

  // Units count + available
  col.accessor("units", {
    header: ({ column }) => <ColumnHeader column={column} title="Units" />,
    cell: ({ row }) => (
      <div className="tabular-nums">
        <p className="font-medium">{row.original.units}</p>
        <p className="text-caption text-ink-3">Available: {row.original.units - row.original.occupiedUnits}</p>
      </div>
    ),
    meta: { className: "w-28" },
  }),

  // Occupancy % with a thin progress bar (calculated from occupied / total units)
  col.accessor((b) => (b.units ? Math.round((b.occupiedUnits / b.units) * 100) : 0), {
    id: "occupancy",
    header: ({ column }) => <ColumnHeader column={column} title="Occupancy" />,
    cell: ({ getValue }) => {
      const pct = getValue();
      // Green when high, amber when medium, red when low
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

  // Status badge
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

  // Actions: view details + more menu (menu added later)
  col.display({
    id: "actions",
    header: () => <span>Actions</span>,
    cell: ({ row }) => (
      <div className="flex items-center gap-1">
        <Link
          href={`/locations/buildings/${row.original.id}`}
          aria-label="View building"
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
]);

export default function BuildingsTable({ data }: { data: Building[] }) {
  return (
    <DataTable
      columns={columns}
      data={data}
      getRowId={(b) => b.id}
      emptyState={
        <div className="flex flex-col items-center gap-2">
          <Building2 className="size-8 text-ink-3" />
          <p className="font-medium text-ink">No buildings found</p>
          <p className="text-small">Try changing the filters or add a new building.</p>
        </div>
      }
    />
  );
}
