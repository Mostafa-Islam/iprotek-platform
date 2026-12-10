"use client";
/**
 * File: features/maintenance/components/assets-table.tsx
 * Purpose: Assets list — filter bar (building, category, status, criticality) above the shared
 *          DataTable: code, main photo thumbnail + name + category, location (building / level / unit), status,
 *          criticality, warranty ("Expired" / "Expires in X days"), view + ⋯ actions.
 *          compact = building / unit detail pages: no filter bar, no QR label bar.
 *          Asset Register: QR label bar above the rows (selected rows / every row in the filter → /assets/labels).
 *          Without "editLists" the rows only get the View link (no ⋯ menu) — the core pages
 *          don't load the form lists; editing happens on the asset page.
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { Boxes, Eye } from "lucide-react";
import Badge from "@/components/ui/badge";
import DataTable from "@/components/ui/data-table/data-table";
import ColumnHeader from "@/components/ui/data-table/column-header";
import { selectColumn } from "@/components/ui/data-table/select-column";
import { columnHelper } from "@/components/ui/data-table/features";
import FilterSelect from "@/components/ui/filter-select";
import { ASSET_STATUS_LABEL, ASSET_STATUS_OPTIONS, ASSET_STATUS_TONE, CRITICALITY_LABEL, CRITICALITY_OPTIONS, CRITICALITY_TONE } from "../tones";
import type { Asset } from "../types";
import type { AssetFormLists } from "./asset-form";
import AssetRowActions from "./asset-row-actions";
import AssetLabelBar from "./asset-label-bar";
import AssetThumb from "./asset-thumb";
import WarrantyBadge from "./warranty-badge";

const col = columnHelper<Asset>();

// Filter bar values ("" = all)
type Filters = { buildingId: string; categoryId: string; status: string; criticality: string };
const NO_FILTERS: Filters = { buildingId: "", categoryId: "", status: "", criticality: "" };

type AssetsTableProps = {
    data: Asset[];
    editLists?: AssetFormLists; // given → ⋯ menu with Edit / Delete
    compact?: boolean;
    emptyText?: string;
};

export default function AssetsTable({ data, editLists, compact = false, emptyText }: AssetsTableProps) {
    const [filters, setFilters] = useState<Filters>(NO_FILTERS);

    // Filter options from the rows themselves (works without the category / building lists)
    const buildingOptions = useMemo(() => uniqueOptions(data.map((a) => ({ value: a.buildingId, label: a.buildingName }))), [data]);
    const categoryOptions = useMemo(() => uniqueOptions(data.map((a) => ({ value: a.categoryId, label: a.categoryName }))), [data]);

    // Rows after the filter bar
    const filtered = useMemo(
        () =>
            data.filter(
                (a) =>
                    (!filters.buildingId || a.buildingId === filters.buildingId) &&
                    (!filters.categoryId || a.categoryId === filters.categoryId) &&
                    (!filters.status || a.status === filters.status) &&
                    (!filters.criticality || a.criticality === filters.criticality)
            ),
        [data, filters]
    );

    // Columns depend on the lists passed to the Edit form in the ⋯ menu
    const columns = useMemo(
        () =>
            col.columns([
                selectColumn<Asset>(),

                // AST-00001 → asset page
                col.accessor("assetCode", {
                    header: ({ column }) => <ColumnHeader column={column} title="Code" />,
                    cell: ({ row }) => (
                        <Link href={`/assets/${row.original.id}`} className="font-mono font-semibold text-primary-600 hover:underline">
                            {row.original.assetCode}
                        </Link>
                    ),
                    filterFn: "includesString",
                    meta: { filter: "text", className: "w-32" },
                }),

                // Name + category badge
                col.accessor("name", {
                    header: ({ column }) => <ColumnHeader column={column} title="Asset" />,
                    cell: ({ row }) => (
                        <div className="flex items-center gap-3">
                            <AssetThumb assetId={row.original.id} mainPhotoId={row.original.mainPhotoId} name={row.original.name} />
                            <div>
                                <p className="font-semibold text-ink">{row.original.name}</p>
                                <Badge tone={row.original.categoryColor}>{row.original.categoryName}</Badge>
                            </div>
                        </div>
                    ),
                    filterFn: "includesString",
                    meta: { filter: "text" },
                }),

                // Building, then level • unit under it
                col.accessor((a) => [a.buildingName, a.levelName, a.unitNumber].filter(Boolean).join(" "), {
                    id: "location",
                    header: ({ column }) => <ColumnHeader column={column} title="Location" />,
                    cell: ({ row }) => (
                        <div>
                            <p className="font-medium text-ink">{row.original.buildingName}</p>
                            <p className="text-caption text-ink-3">
                                {row.original.levelName ?? "Whole building"}
                                {row.original.unitNumber && <span className="font-mono"> • {row.original.unitNumber}</span>}
                            </p>
                        </div>
                    ),
                    filterFn: "includesString",
                    meta: { filter: "text" },
                }),

                col.accessor("status", {
                    header: ({ column }) => <ColumnHeader column={column} title="Status" />,
                    cell: ({ getValue }) => (
                        <Badge tone={ASSET_STATUS_TONE[getValue()]} dot>
                            {ASSET_STATUS_LABEL[getValue()]}
                        </Badge>
                    ),
                    meta: { className: "w-40" },
                }),

                col.accessor("criticality", {
                    header: ({ column }) => <ColumnHeader column={column} title="Criticality" />,
                    cell: ({ getValue }) => <Badge tone={CRITICALITY_TONE[getValue()]}>{CRITICALITY_LABEL[getValue()]}</Badge>,
                    meta: { className: "w-28" },
                }),

                // Sorted by days left (no date = last)
                col.accessor((a) => a.warrantyDays ?? Number.MAX_SAFE_INTEGER, {
                    id: "warranty",
                    header: ({ column }) => <ColumnHeader column={column} title="Warranty" />,
                    cell: ({ row }) => <WarrantyBadge expiry={row.original.warrantyExpiry} days={row.original.warrantyDays} state={row.original.warrantyState} />,
                    meta: { className: "w-40" },
                }),

                // View page + ⋯ menu (only when the form lists were passed)
                col.display({
                    id: "actions",
                    header: () => <span>Actions</span>,
                    cell: ({ row }) => (
                        <div className="flex items-center gap-1">
                            <Link
                                href={`/assets/${row.original.id}`}
                                aria-label="View asset"
                                className="grid size-8 place-items-center rounded-control border border-border text-ink-2 hover:bg-primary-50 hover:text-primary-700"
                            >
                                <Eye className="size-4" />
                            </Link>
                            {editLists && <AssetRowActions asset={row.original} {...editLists} />}
                        </div>
                    ),
                    meta: { className: "w-24" },
                }),
            ]),
        [editLists]
    );

    const table = (
        <DataTable
            columns={columns}
            data={filtered}
            getRowId={(a) => a.id}
            showTips={!compact}
            // Asset Register only: print QR labels of the ticked rows / of every row in the filter
            bulkBar={compact ? undefined : (state) => <AssetLabelBar {...state} />}
            emptyState={
                <div className="flex flex-col items-center gap-2">
                    <Boxes className="size-8 text-ink-3" />
                    <p className="font-medium text-ink">No assets found</p>
                    <p className="text-small">{emptyText ?? "Try changing the filters or add a new asset."}</p>
                </div>
            }
        />
    );

    // Building / unit pages: just the table
    if (compact) return table;

    const activeFilters = Object.values(filters).some(Boolean);
    const setFilter = (key: keyof Filters, value: string) => setFilters((f) => ({ ...f, [key]: value }));

    return (
        <>
            {/* ---------- Filter bar ---------- */}
            <div className="mb-4 flex flex-wrap items-center gap-2">
                <FilterSelect label="Buildings" value={filters.buildingId} options={buildingOptions} onChange={(v) => setFilter("buildingId", v)} />
                <FilterSelect label="Categories" value={filters.categoryId} options={categoryOptions} onChange={(v) => setFilter("categoryId", v)} />
                <FilterSelect label="Statuses" value={filters.status} options={ASSET_STATUS_OPTIONS} onChange={(v) => setFilter("status", v)} />
                <FilterSelect label="Criticality" value={filters.criticality} options={CRITICALITY_OPTIONS} onChange={(v) => setFilter("criticality", v)} />
                {activeFilters && (
                    <button type="button" onClick={() => setFilters(NO_FILTERS)} className="h-9 px-2 text-small font-medium text-primary-600 hover:underline">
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
function uniqueOptions(list: { value: string; label: string }[]) {
    const byValue = new Map(list.map((o) => [o.value, o]));
    return [...byValue.values()].sort((a, b) => a.label.localeCompare(b.label));
}
