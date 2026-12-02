"use client";
/**
 * File: components/ui/data-table/column-header.tsx
 * Purpose: Table header cell content — the title, plus a sort arrow when the column is sortable.
 */
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import type { Column, RowData } from "@tanstack/react-table";
import type { AppTableFeatures } from "./features";

type ColumnHeaderProps<TData extends RowData, TValue> = {
    column: Column<AppTableFeatures, TData, TValue>;
    title: string;
};

export default function ColumnHeader<TData extends RowData, TValue>({ column, title }: ColumnHeaderProps<TData, TValue>) {
    // Not sortable → plain text
    if (!column.getCanSort()) return <span>{title}</span>;

    // "asc" | "desc" | false
    const sorted = column.getIsSorted();

    // Clickable title that cycles: none → ascending → descending
    return (
        <button
            type="button"
            onClick={column.getToggleSortingHandler()}
            className="inline-flex items-center gap-1.5 uppercase hover:text-ink"
        >
            {title}
            {sorted === "asc" && <ArrowUp className="size-3.5 text-primary-600" />}
            {sorted === "desc" && <ArrowDown className="size-3.5 text-primary-600" />}
            {!sorted && <ArrowUpDown className="size-3.5 opacity-50" />}
        </button>
    );
}