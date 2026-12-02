"use client";
/**
 * File: components/ui/data-table/select-column.tsx
 * Purpose: Ready-made checkbox column for row selection.
 * Add it as the first column of any table: columns = [selectColumn<Building>(), ...]
 */
import type { RowData } from "@tanstack/react-table";
import { columnHelper } from "./features";

// Shared checkbox style
const checkbox = "size-4 cursor-pointer rounded border-border-strong accent-primary-600";

export function selectColumn<TData extends RowData>() {
    return columnHelper<TData>().display({
        id: "select",
        meta: { className: "w-10" },

        // Header checkbox: selects/unselects all rows on the current page
        header: ({ table }) => (
            <input
                type="checkbox"
                aria-label="Select all"
                className={checkbox}
                checked={table.getIsAllPageRowsSelected()}
                onChange={(e) => table.toggleAllPageRowsSelected(e.target.checked)}
            />
        ),

        // Row checkbox (handler supports Shift+click to select a range)
        cell: ({ row }) => (
            <input
                type="checkbox"
                aria-label="Select row"
                className={checkbox}
                checked={row.getIsSelected()}
                onChange={row.getToggleSelectedHandler()}
            />
        ),
    });
}