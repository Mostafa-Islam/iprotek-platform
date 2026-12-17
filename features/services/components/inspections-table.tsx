"use client";
/**
 * File: features/services/components/inspections-table.tsx
 * Purpose: Move-in / move-out forms (Step 43, inspections.view): unit, resident, the move date, who signed, damaged items, status; filters
 *          search, kind, building, status.
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { ClipboardCheck, Search } from "lucide-react";
import Badge from "@/components/ui/badge";
import ColumnHeader from "@/components/ui/data-table/column-header";
import DataTable from "@/components/ui/data-table/data-table";
import { columnHelper } from "@/components/ui/data-table/features";
import FilterSelect from "@/components/ui/filter-select";
import { inputClass } from "@/components/ui/form/field";
import FormattedDate from "@/components/ui/formatted-date";
import { cn } from "@/lib/utils";
import { INSPECTION_STATUS_LABEL, INSPECTION_STATUS_OPTIONS, INSPECTION_STATUS_TONE, KIND_LABEL, KIND_TONE } from "../tones";
import type { InspectionRow } from "../types";

const col = columnHelper<InspectionRow>();
const KINDS = [
    { value: "MOVE_IN", label: "Move-in" },
    { value: "MOVE_OUT", label: "Move-out" },
];

const columns = col.columns([
    col.accessor("code", {
        header: ({ column }) => <ColumnHeader column={column} title="Form" />,
        cell: ({ row: { original: f } }) => (
            <div className="flex items-center gap-3">
                <Link href={`/inspections/${f.id}`} className="font-mono font-semibold text-primary-600 hover:underline">
                    {f.code}
                </Link>
                <Badge tone={KIND_TONE[f.kind]}>{KIND_LABEL[f.kind]}</Badge>
            </div>
        ),
    }),
    col.accessor("unitNumber", {
        header: ({ column }) => <ColumnHeader column={column} title="Unit" />,
        cell: ({ row: { original: f } }) => (
            <div className="text-small">
                <p className="font-medium text-ink">{f.unitNumber}</p>
                <p className="text-caption text-ink-3">{f.buildingName}</p>
            </div>
        ),
    }),
    col.accessor("residentName", {
        header: ({ column }) => <ColumnHeader column={column} title="Resident" />,
        cell: ({ getValue }) => <span className="text-small text-ink">{getValue()}</span>,
    }),
    col.accessor((f) => (f.kind === "MOVE_IN" ? f.movedInOn : (f.movedOutOn ?? "")), {
        id: "moved",
        header: ({ column }) => <ColumnHeader column={column} title="Moved" />,
        cell: ({ getValue }) => <span className="text-small whitespace-nowrap text-ink-2">{getValue() ? <FormattedDate value={getValue()} /> : "Not yet"}</span>,
        meta: { className: "w-32" },
    }),
    col.accessor("damagedCount", {
        header: ({ column }) => <ColumnHeader column={column} title="Damaged" />,
        cell: ({ getValue }) => (getValue() ? <Badge tone="danger">{getValue()}</Badge> : <span className="text-ink-3">—</span>),
        meta: { className: "w-28" },
    }),
    col.accessor("status", {
        header: ({ column }) => <ColumnHeader column={column} title="Status" />,
        cell: ({ row: { original: f } }) => (
            <div>
                <Badge tone={INSPECTION_STATUS_TONE[f.status]} dot>
                    {INSPECTION_STATUS_LABEL[f.status]}
                </Badge>
                {f.status === "OPEN" && f.signedBy.length > 0 && <p className="mt-1 text-caption text-ink-3">Signed by the {f.signedBy[0] === "STAFF" ? "staff member" : "resident"}</p>}
            </div>
        ),
        meta: { className: "w-60" },
    }),
]);

export default function InspectionsTable({ data }: { data: InspectionRow[] }) {
    const [filters, setFilters] = useState({ search: "", kind: "", buildingId: "", status: "" });
    const set = (key: keyof typeof filters, value: string) => setFilters((f) => ({ ...f, [key]: value }));
    const buildings = useMemo(() => [...new Map(data.map((f) => [f.buildingId, f.buildingName])).entries()].map(([value, label]) => ({ value, label })), [data]);
    const filtered = useMemo(() => {
        const text = filters.search.trim().toLowerCase();
        return data.filter((f) => (!filters.kind || f.kind === filters.kind) && (!filters.buildingId || f.buildingId === filters.buildingId) && (!filters.status || f.status === filters.status) && (!text || [f.code, f.unitNumber, f.residentName].some((v) => v.toLowerCase().includes(text))));
    }, [data, filters]);

    return (
        <>
            <div className="mb-4 flex flex-wrap items-center gap-2">
                <div className="relative">
                    <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
                    <input aria-label="Search forms" value={filters.search} onChange={(e) => set("search", e.target.value)} placeholder="Search form, unit, resident" className={cn(inputClass, "h-9 w-60 ps-9")} />
                </div>
                <FilterSelect label="Forms" value={filters.kind} options={KINDS} onChange={(v) => set("kind", v)} />
                <FilterSelect label="Buildings" value={filters.buildingId} options={buildings} onChange={(v) => set("buildingId", v)} />
                <FilterSelect label="Statuses" value={filters.status} options={INSPECTION_STATUS_OPTIONS} onChange={(v) => set("status", v)} />
            </div>
            <DataTable
                columns={columns}
                data={filtered}
                getRowId={(f) => f.id}
                emptyState={
                    <div className="flex flex-col items-center gap-2">
                        <ClipboardCheck className="size-8 text-ink-3" />
                        <p className="font-medium text-ink">No forms here</p>
                        <p className="text-small">A form is made when an owner or a master tenant moves in or out.</p>
                    </div>
                }
            />
        </>
    );
}
