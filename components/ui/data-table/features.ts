/**
 * File: components/ui/data-table/features.ts
 * Purpose: TanStack Table v9 setup shared by every table in the app.
 * Registers the features we use: sorting, column filters, pagination, row selection,
 * plus our custom column "meta" (filter type + options for the filter row).
 */
import {
    columnFilteringFeature,
    createColumnHelper,
    createFilteredRowModel,
    createPaginatedRowModel,
    createSortedRowModel,
    filterFn_equalsString,
    filterFn_includesString,
    metaHelper,
    rowPaginationFeature,
    rowSelectionFeature,
    rowSortingFeature,
    sortFn_alphanumeric,
    sortFn_basic,
    sortFn_text,
    tableFeatures,
    type ColumnDef,
    type RowData,
} from "@tanstack/react-table";

// Extra info each column can carry — tells the filter row what input to draw
export type DataTableColumnMeta = {
    filter?: "text" | "select";                        // text input or dropdown
    options?: { label: string; value: string }[];      // dropdown choices (for "select")
    className?: string;                                // extra classes for header + cells (width, alignment)
};

// Features registered once (order matters: feature first, then its row model)
export const tableFeaturesConfig = tableFeatures({
    columnMeta: metaHelper<DataTableColumnMeta>(),

    // Sorting (click column headers)
    rowSortingFeature,
    sortedRowModel: createSortedRowModel(),
    sortFns: { alphanumeric: sortFn_alphanumeric, text: sortFn_text, basic: sortFn_basic },

    // Filter row under the headers
    columnFilteringFeature,
    filteredRowModel: createFilteredRowModel(),
    filterFns: { includesString: filterFn_includesString, equalsString: filterFn_equalsString },

    // Pagination footer
    rowPaginationFeature,
    paginatedRowModel: createPaginatedRowModel(),

    // Checkbox selection
    rowSelectionFeature,
});

export type AppTableFeatures = typeof tableFeaturesConfig;

// Column definition type for any row type, e.g. AppColumnDef<Building>
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AppColumnDef<TData extends RowData> = ColumnDef<AppTableFeatures, TData, any>;

// Creates a typed column helper for a row type: const col = columnHelper<Building>()
export function columnHelper<TData extends RowData>() {
    return createColumnHelper<AppTableFeatures, TData>();
}