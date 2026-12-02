"use client";
/**
 * File: components/ui/data-table/pagination.tsx
 * Purpose: Table footer — "Showing x to y of z entries", items per page,
 * page buttons (« ‹ 1 2 3 › ») and "Go to page".
 */
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
import type { ReactTable, RowData } from "@tanstack/react-table";
import { cn } from "@/lib/utils";
import type { AppTableFeatures } from "./features";

type PaginationProps<TData extends RowData> = {
    table: ReactTable<AppTableFeatures, TData>;
};

const PAGE_SIZES = [10, 20, 50];

export default function Pagination<TData extends RowData>({ table }: PaginationProps<TData>) {
    // Current page info from table state
    const { pageIndex, pageSize } = table.state.pagination;
    const pageCount = Math.max(table.getPageCount(), 1);
    const total = table.getFilteredRowModel().rows.length; // rows after filters

    // "Showing 11 to 20 of 42 entries"
    const from = total === 0 ? 0 : pageIndex * pageSize + 1;
    const to = Math.min((pageIndex + 1) * pageSize, total);

    // Up to 5 page numbers around the current page
    const start = Math.max(0, Math.min(pageIndex - 2, pageCount - 5));
    const pages = Array.from({ length: Math.min(5, pageCount) }, (_, i) => start + i);

    // Shared style for the small square buttons
    const btn =
        "grid size-8 place-items-center rounded-control border border-border bg-surface text-small text-ink-2 hover:bg-primary-50 disabled:pointer-events-none disabled:opacity-40";

    return (
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border px-5 py-4 text-small text-ink-2">
            {/* Left: entries count */}
            <p>
                Showing {from} to {to} of {total} entries
            </p>

            <div className="flex flex-wrap items-center gap-4">
                {/* Items per page */}
                <label className="flex items-center gap-2">
                    Items per page:
                    <select
                        value={pageSize}
                        onChange={(e) => table.setPageSize(Number(e.target.value))}
                        className="h-8 rounded-control border border-border bg-surface px-2"
                    >
                        {PAGE_SIZES.map((size) => (
                            <option key={size} value={size}>
                                {size}
                            </option>
                        ))}
                    </select>
                </label>

                {/* Page buttons */}
                <div className="flex items-center gap-1">
                    <button type="button" className={btn} onClick={() => table.setPageIndex(0)} disabled={!table.getCanPreviousPage()} aria-label="First page">
                        <ChevronsLeft className="size-4 rtl:rotate-180" />
                    </button>
                    <button type="button" className={btn} onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()} aria-label="Previous page">
                        <ChevronLeft className="size-4 rtl:rotate-180" />
                    </button>

                    {pages.map((p) => (
                        <button
                            key={p}
                            type="button"
                            onClick={() => table.setPageIndex(p)}
                            className={cn(btn, p === pageIndex && "border-primary-600 bg-primary-600 font-semibold text-white hover:bg-primary-600")}
                        >
                            {p + 1}
                        </button>
                    ))}

                    <button type="button" className={btn} onClick={() => table.nextPage()} disabled={!table.getCanNextPage()} aria-label="Next page">
                        <ChevronRight className="size-4 rtl:rotate-180" />
                    </button>
                    <button type="button" className={btn} onClick={() => table.setPageIndex(pageCount - 1)} disabled={!table.getCanNextPage()} aria-label="Last page">
                        <ChevronsRight className="size-4 rtl:rotate-180" />
                    </button>
                </div>

                {/* Go to page */}
                <label className="flex items-center gap-2">
                    Go to page
                    <input
                        type="number"
                        min={1}
                        max={pageCount}
                        defaultValue={pageIndex + 1}
                        key={pageIndex} // resets the input when the page changes
                        onKeyDown={(e) => {
                            // Jump when Enter is pressed (number kept inside 1…pageCount)
                            if (e.key === "Enter") {
                                const page = Number(e.currentTarget.value);
                                table.setPageIndex(Math.min(Math.max(page, 1), pageCount) - 1);
                            }
                        }}
                        className="h-8 w-14 rounded-control border border-border bg-surface px-2 text-center"
                    />
                    of {pageCount}
                </label>
            </div>
        </div>
    );
}