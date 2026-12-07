"use client";
/**
 * File: features/maintenance/parts/components/parts-table.tsx
 * Purpose: Parts list — filter bar (search, category, store, stock status) above the shared DataTable:
 *          code, name + category, on hand (total; the chosen store's quantity under it), reorder level,
 *          stock badge (In stock / Low / Out — from the API), unit cost, view + ⋯ actions.
 *          compact = asset page (no filter bar).
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { Eye, Package, Search } from "lucide-react";
import Badge from "@/components/ui/badge";
import DataTable from "@/components/ui/data-table/data-table";
import ColumnHeader from "@/components/ui/data-table/column-header";
import { columnHelper } from "@/components/ui/data-table/features";
import FilterSelect from "@/components/ui/filter-select";
import { inputClass } from "@/components/ui/form/field";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { formatQuantity, STOCK_STATUS_LABEL, STOCK_STATUS_OPTIONS, STOCK_STATUS_TONE } from "../tones";
import type { Part, PartFormOptions, PartPermissions } from "../types";
import PartRowActions from "./part-row-actions";

const col = columnHelper<Part>();

// Filter values ("" = all)
type Filters = { search: string; categoryId: string; storeId: string; stock: string };
const NO_FILTERS: Filters = { search: "", categoryId: "", storeId: "", stock: "" };

type PartsTableProps = { data: Part[]; options?: PartFormOptions; can: PartPermissions; compact?: boolean };

export default function PartsTable({ data, options, can, compact = false }: PartsTableProps) {
    const [filters, setFilters] = useState<Filters>(NO_FILTERS);

    // Rows after the filter bar (store = parts with stock in that store)
    const filtered = useMemo(() => {
        const text = filters.search.trim().toLowerCase();
        return data.filter(
            (p) =>
                (!filters.categoryId || p.categoryId === filters.categoryId) &&
                (!filters.storeId || p.stock.some((s) => s.storeId === filters.storeId && s.quantity > 0)) &&
                (!filters.stock || p.stockStatus === filters.stock) &&
                (!text || [p.partCode, p.name, p.partNumber ?? "", p.brand ?? ""].some((t) => t.toLowerCase().includes(text)))
        );
    }, [data, filters]);

    // Filter options from the rows themselves (categories) and the form lists (stores)
    const categoryOptions = useMemo(() => [...new Map(data.map((p) => [p.categoryId, { value: p.categoryId, label: p.categoryName }])).values()].sort((a, b) => a.label.localeCompare(b.label)), [data]);
    const storeOptions = (options?.stores ?? []).map((s) => ({ value: s.id, label: s.name }));
    const storeId = filters.storeId;

    const columns = useMemo(
        () =>
            col.columns([
                col.accessor("partCode", {
                    header: ({ column }) => <ColumnHeader column={column} title="Code" />,
                    cell: ({ row }) => (
                        <Link href={`/parts/${row.original.id}`} className="font-mono font-semibold text-primary-600 hover:underline">
                            {row.original.partCode}
                        </Link>
                    ),
                    meta: { className: "w-32" },
                }),
                col.accessor("name", {
                    header: ({ column }) => <ColumnHeader column={column} title="Part" />,
                    cell: ({ row }) => (
                        <div className="max-w-72">
                            <p className="truncate font-semibold text-ink">
                                {row.original.name}
                                {row.original.status === "INACTIVE" && <span className="ms-2 text-caption font-normal text-ink-3">(inactive)</span>}
                            </p>
                            <div className="flex items-center gap-2">
                                <Badge tone={row.original.categoryColor}>{row.original.categoryName}</Badge>
                                {row.original.partNumber && <span className="truncate font-mono text-caption text-ink-3">{row.original.partNumber}</span>}
                            </div>
                        </div>
                    ),
                }),
                // Total of all stores; with a store filter, that store's quantity under it
                col.accessor("onHand", {
                    header: ({ column }) => <ColumnHeader column={column} title="On hand" />,
                    cell: ({ row }) => (
                        <div>
                            <p className="font-semibold tabular-nums text-ink">{formatQuantity(row.original.onHand, row.original.unit)}</p>
                            {storeId && (
                                <p className="text-caption text-ink-3">
                                    {formatQuantity(row.original.stock.find((s) => s.storeId === storeId)?.quantity ?? 0, row.original.unit)} in this store
                                </p>
                            )}
                        </div>
                    ),
                    meta: { className: "w-36" },
                }),
                col.accessor("minQuantity", {
                    header: ({ column }) => <ColumnHeader column={column} title="Reorder at" />,
                    cell: ({ row }) => <span className="tabular-nums text-ink-2">{formatQuantity(row.original.minQuantity, row.original.unit)}</span>,
                    meta: { className: "w-32" },
                }),
                col.accessor("stockStatus", {
                    header: ({ column }) => <ColumnHeader column={column} title="Stock" />,
                    cell: ({ getValue }) => (
                        <Badge tone={STOCK_STATUS_TONE[getValue()]} dot>
                            {STOCK_STATUS_LABEL[getValue()]}
                        </Badge>
                    ),
                    meta: { className: "w-32" },
                }),
                col.accessor("unitCost", {
                    header: ({ column }) => <ColumnHeader column={column} title="Unit cost" />,
                    cell: ({ getValue }) => <span className="tabular-nums">{formatMoney(getValue())}</span>,
                    meta: { className: "w-32" },
                }),
                col.display({
                    id: "actions",
                    header: () => <span>Actions</span>,
                    cell: ({ row }) => (
                        <div className="flex items-center gap-1">
                            <Link href={`/parts/${row.original.id}`} aria-label="View part" className="grid size-8 place-items-center rounded-control border border-border text-ink-2 hover:bg-primary-50 hover:text-primary-700">
                                <Eye className="size-4" />
                            </Link>
                            {options && (can.edit || can.delete) && <PartRowActions part={row.original} options={options} can={can} />}
                        </div>
                    ),
                    meta: { className: "w-24" },
                }),
            ]),
        [options, can, storeId]
    );

    const table = (
        <DataTable
            columns={columns}
            data={filtered}
            getRowId={(p) => p.id}
            showTips={!compact}
            emptyState={
                <div className="flex flex-col items-center gap-2">
                    <Package className="size-8 text-ink-3" />
                    <p className="font-medium text-ink">No parts found</p>
                    <p className="text-small">{compact ? "No parts are marked as compatible with this asset." : "Try changing the filters or add a part."}</p>
                </div>
            }
        />
    );
    if (compact) return table;

    const active = Object.values(filters).some(Boolean);
    const set = (key: keyof Filters, value: string) => setFilters((f) => ({ ...f, [key]: value }));

    return (
        <>
            {/* ---------- Filter bar ---------- */}
            <div className="mb-4 flex flex-wrap items-center gap-2">
                <div className="relative">
                    <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
                    <input aria-label="Search parts" value={filters.search} onChange={(e) => set("search", e.target.value)} placeholder="Search code, name, part no." className={cn(inputClass, "h-9 w-60 ps-9")} />
                </div>
                <FilterSelect label="Categories" value={filters.categoryId} options={categoryOptions} onChange={(v) => set("categoryId", v)} />
                <FilterSelect label="Stores" value={filters.storeId} options={storeOptions} onChange={(v) => set("storeId", v)} />
                <FilterSelect label="Stock levels" value={filters.stock} options={STOCK_STATUS_OPTIONS} onChange={(v) => set("stock", v)} />
                {active && (
                    <button type="button" onClick={() => setFilters(NO_FILTERS)} className="h-9 px-2 text-small font-medium text-primary-600 hover:underline">
                        Clear filters
                    </button>
                )}
            </div>
            {table}
        </>
    );
}
