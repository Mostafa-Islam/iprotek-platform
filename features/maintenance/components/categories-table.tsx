"use client";
/**
 * File: features/maintenance/components/categories-table.tsx
 * Purpose: One category list (one type) — code, name (colored badge), description, used by, ⋯ actions.
 *          Used 4 times on Settings → Categories.
 */
import { Tags } from "lucide-react";
import Badge from "@/components/ui/badge";
import DataTable from "@/components/ui/data-table/data-table";
import ColumnHeader from "@/components/ui/data-table/column-header";
import { columnHelper } from "@/components/ui/data-table/features";
import type { Category } from "../types";
import CategoryRowActions from "./category-row-actions";

const col = columnHelper<Category>();

// Columns don't depend on props → defined once, outside the component
const columns = col.columns([
    col.accessor("code", {
        header: ({ column }) => <ColumnHeader column={column} title="Code" />,
        cell: ({ getValue }) => <span className="font-mono font-semibold text-ink">{getValue()}</span>,
        meta: { className: "w-28" },
    }),

    col.accessor("name", {
        header: ({ column }) => <ColumnHeader column={column} title="Name" />,
        cell: ({ row }) => <Badge tone={row.original.color}>{row.original.name}</Badge>,
    }),

    col.accessor("description", {
        header: () => <span>Description</span>,
        cell: ({ getValue }) => <span className="text-small text-ink-2">{getValue() ?? "-"}</span>,
        enableSorting: false,
    }),

    // Records using it (assets for now; work orders / parts / PM later)
    col.accessor("usedBy", {
        header: ({ column }) => <ColumnHeader column={column} title="Used by" />,
        cell: ({ getValue }) => <span className="tabular-nums">{getValue()}</span>,
        meta: { className: "w-28" },
    }),

    col.display({
        id: "actions",
        header: () => <span>Actions</span>,
        cell: ({ row }) => <CategoryRowActions category={row.original} />,
        meta: { className: "w-20" },
    }),
]);

export default function CategoriesTable({ data }: { data: Category[] }) {
    return (
        <DataTable
            columns={columns}
            data={data}
            getRowId={(c) => c.id}
            showTips={false}
            emptyState={
                <div className="flex flex-col items-center gap-2">
                    <Tags className="size-8 text-ink-3" />
                    <p className="font-medium text-ink">No categories yet</p>
                    <p className="text-small">Add the first one with &quot;Add Category&quot;.</p>
                </div>
            }
        />
    );
}
