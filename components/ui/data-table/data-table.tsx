"use client";
/**
 * File: components/ui/data-table/data-table.tsx
 * Purpose: The one table used by every list page.
 * Gives: sortable headers, filter row under the headers, checkbox selection,
 * tips bar, empty state and pagination. Each page only passes its columns + data.
 * paginate={false} = the server pages the rows (e.g. the audit log): EVERY row received is shown (the rows are read
 * before the pagination step, no page size / page index is kept in the browser) and there is no footer here —
 * the page uses ServerPagination instead.
 * bulkBar = optional bar above the rows for bulk actions; it gets the selected rows and the rows shown after
 * every filter / sort (all pages), e.g. the Asset Register's "Print labels" / "Print all in this filter".
 */
import { useState } from "react";
import { Lightbulb, X } from "lucide-react";
import { useTable, type RowData } from "@tanstack/react-table";
import { cn } from "@/lib/utils";
import { tableFeaturesConfig, type AppColumnDef } from "./features";
import Pagination from "./pagination";

type DataTableProps<TData extends RowData> = {
    columns: AppColumnDef<TData>[];
    data: TData[];
    getRowId: (row: TData) => string;   // stable ID for selection, e.g. (b) => b.id
    emptyState?: React.ReactNode;       // shown when there are no rows
    showTips?: boolean;
    rowClassName?: (row: TData) => string | undefined; // e.g. red rows with errors (import review)
    pageSize?: number;                  // rows per page (default 10)
    paginate?: boolean;                 // false = rows are already one server page (no footer, no client paging)
    bulkBar?: (state: BulkBarState<TData>) => React.ReactNode; // bulk actions above the rows
};

// What a bulk-action bar receives
export type BulkBarState<TData> = {
    selected: TData[];          // ticked rows
    shown: TData[];             // rows left after the column filters, in the sorted order (every page)
    clearSelection: () => void;
};

export default function DataTable<TData extends RowData>({
    columns,
    data,
    getRowId,
    emptyState,
    showTips = true,
    rowClassName,
    pageSize = 10,
    paginate = true,
    bulkBar,
}: DataTableProps<TData>) {
    // Tips bar can be closed by the user
    const [tipsOpen, setTipsOpen] = useState(showTips);

    // Create the table with our shared features (sorting, filters, pagination, selection)
    const table = useTable({
        features: tableFeaturesConfig,
        columns,
        data,
        getRowId,
        // Browser paging only for client-paged tables (server-paged ones don't use the pagination state at all)
        ...(paginate ? { initialState: { pagination: { pageIndex: 0, pageSize } } } : {}),
    });

    // Client-paged: the current page. Server-paged: all rows (sorted / filtered, but never sliced into pages).
    // initialState is read only when the table mounts, so a page size must never depend on the data.
    const rows = paginate ? table.getRowModel().rows : table.getPrePaginatedRowModel().rows;
    // Show the filter row only if at least one column has a filter
    const hasFilters = table.getAllLeafColumns().some((c) => c.columnDef.meta?.filter);

    return (
        <div className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
            {/* ---------- Tips bar ---------- */}
            {tipsOpen && (
                <div className="flex items-center gap-2 border-b border-primary-100 bg-primary-50 px-5 py-2.5 text-small text-primary-700">
                    <Lightbulb className="size-4 text-warning" />
                    <span>
                        <b>Tips:</b> Click column headers to sort • Use the filter row below headers for column filtering • Select rows for bulk actions
                    </span>
                    <button type="button" onClick={() => setTipsOpen(false)} className="ms-auto rounded p-1 hover:bg-primary-100" aria-label="Close tips">
                        <X className="size-4" />
                    </button>
                </div>
            )}

            {/* ---------- Bulk actions (optional) ---------- */}
            {bulkBar?.({
                selected: table.getSelectedRowModel().rows.map((r) => r.original),
                shown: table.getPrePaginatedRowModel().rows.map((r) => r.original),
                clearSelection: () => table.resetRowSelection(),
            })}

            <div className="overflow-x-auto">
                <table className="w-full text-start">
                    <thead>
                        {/* ---------- Header row ---------- */}
                        {table.getHeaderGroups().map((group) => (
                            <tr key={group.id} className="border-b border-border bg-bg/60">
                                {group.headers.map((header) => (
                                    <th
                                        key={header.id}
                                        className={cn(
                                            "px-4 py-3 text-start text-overline font-semibold uppercase tracking-wider text-ink-3",
                                            header.column.columnDef.meta?.className
                                        )}
                                    >
                                        {header.isPlaceholder ? null : <table.FlexRender header={header} />}
                                    </th>
                                ))}
                            </tr>
                        ))}

                        {/* ---------- Filter row (text inputs / "All" dropdowns) ---------- */}
                        {hasFilters && (
                            <tr className="border-b border-border bg-bg/30">
                                {table.getAllLeafColumns().map((column) => {
                                    const meta = column.columnDef.meta;
                                    const value = (column.getFilterValue() as string | undefined) ?? "";

                                    return (
                                        <th key={column.id} className={cn("px-4 py-2", meta?.className)}>
                                            {/* Text filter */}
                                            {meta?.filter === "text" && (
                                                <input
                                                    value={value}
                                                    onChange={(e) => column.setFilterValue(e.target.value || undefined)}
                                                    className="h-8 w-full min-w-24 rounded-control border border-border bg-surface px-2.5 text-small font-normal outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
                                                />
                                            )}

                                            {/* Dropdown filter — empty value = "All" (no filter) */}
                                            {meta?.filter === "select" && (
                                                <select
                                                    value={value}
                                                    onChange={(e) => column.setFilterValue(e.target.value || undefined)}
                                                    className="h-8 w-full min-w-24 rounded-control border border-border bg-surface px-2 text-small font-normal outline-none focus:border-primary-500"
                                                >
                                                    <option value="">All</option>
                                                    {meta.options?.map((o) => (
                                                        <option key={o.value} value={o.value}>
                                                            {o.label}
                                                        </option>
                                                    ))}
                                                </select>
                                            )}
                                        </th>
                                    );
                                })}
                            </tr>
                        )}
                    </thead>

                    <tbody>
                        {/* ---------- Data rows ---------- */}
                        {rows.map((row) => (
                            <tr
                                key={row.id}
                                className={cn(
                                    "border-b border-border last:border-0 hover:bg-primary-50/40",
                                    row.getIsSelected() && "bg-primary-50/60",
                                    rowClassName?.(row.original)
                                )}
                            >
                                {row.getAllCells().map((cell) => (
                                    <td key={cell.id} className={cn("px-4 py-3.5 align-middle", cell.column.columnDef.meta?.className)}>
                                        <table.FlexRender cell={cell} />
                                    </td>
                                ))}
                            </tr>
                        ))}

                        {/* ---------- Empty state ---------- */}
                        {rows.length === 0 && (
                            <tr>
                                <td colSpan={table.getAllLeafColumns().length} className="px-4 py-16 text-center text-ink-3">
                                    {emptyState ?? "No results found."}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* ---------- Footer ---------- */}
            {paginate && <Pagination table={table} />}
        </div>
    );
}