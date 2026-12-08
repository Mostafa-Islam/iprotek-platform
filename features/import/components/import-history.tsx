"use client";
/**
 * File: features/import/components/import-history.tsx
 * Purpose: Last imports (Settings → Import): when, what, file, who, rows checked, created / skipped and the
 *          status. A preview that can still be imported has a "Continue" link back to its review.
 */
import { useMemo } from "react";
import Link from "next/link";
import { History } from "lucide-react";
import Badge, { type BadgeTone } from "@/components/ui/badge";
import DataTable from "@/components/ui/data-table/data-table";
import ColumnHeader from "@/components/ui/data-table/column-header";
import { columnHelper } from "@/components/ui/data-table/features";
import FormattedDate from "@/components/ui/formatted-date";
import { importHref } from "../entities";
import type { ImportJobSummary, ImportStatus } from "../types";

const col = columnHelper<ImportJobSummary>();

// Status badge
const STATUS: Record<ImportStatus, { label: string; tone: BadgeTone }> = {
    PREVIEW: { label: "Waiting for import", tone: "warning" },
    IMPORTED: { label: "Imported", tone: "success" },
    FAILED: { label: "Failed", tone: "danger" },
    EXPIRED: { label: "Expired", tone: "neutral" },
};

export default function ImportHistory({ data }: { data: ImportJobSummary[] }) {
    const columns = useMemo(
        () =>
            col.columns([
                col.accessor("createdAt", {
                    header: ({ column }) => <ColumnHeader column={column} title="Uploaded" />,
                    cell: ({ row }) => (
                        <div>
                            <p className="font-medium text-ink">
                                <FormattedDate value={row.original.createdAt} time />
                            </p>
                            <p className="text-caption text-ink-3">by {row.original.createdByName}</p>
                        </div>
                    ),
                }),
                col.accessor("label", {
                    header: ({ column }) => <ColumnHeader column={column} title="Data" />,
                    cell: ({ row }) => (
                        <div>
                            <p className="font-semibold text-ink">{row.original.label}</p>
                            <p className="max-w-64 truncate text-caption text-ink-3">{row.original.fileName}</p>
                        </div>
                    ),
                }),
                col.accessor("totalRows", {
                    header: () => <span>Rows checked</span>,
                    cell: ({ row }) => (
                        <span className="tabular-nums">
                            {row.original.totalRows}
                            {row.original.errorRows > 0 && <span className="text-danger"> · {row.original.errorRows} with errors</span>}
                        </span>
                    ),
                }),
                col.accessor("createdCount", {
                    header: () => <span>Result</span>,
                    cell: ({ row }) =>
                        row.original.status === "IMPORTED" ? (
                            <span className="tabular-nums">
                                {row.original.createdCount} created{row.original.skippedCount > 0 && `, ${row.original.skippedCount} skipped`}
                            </span>
                        ) : (
                            <span className="text-ink-3">—</span>
                        ),
                }),
                col.accessor("status", {
                    header: ({ column }) => <ColumnHeader column={column} title="Status" />,
                    cell: ({ row }) => (
                        <div className="flex items-center gap-3">
                            <Badge tone={STATUS[row.original.status].tone} dot>
                                {STATUS[row.original.status].label}
                            </Badge>
                            {row.original.status === "PREVIEW" && (
                                <Link href={importHref(row.original.entity, row.original.id)} className="text-small font-medium text-primary-700 hover:underline">
                                    Continue
                                </Link>
                            )}
                        </div>
                    ),
                }),
            ]),
        []
    );

    return (
        <DataTable
            columns={columns}
            data={data}
            getRowId={(j) => j.id}
            showTips={false}
            emptyState={
                <div className="flex flex-col items-center gap-2">
                    <History className="size-8 text-ink-3" />
                    <p className="font-medium text-ink">No imports yet</p>
                    <p className="text-small">Imported files appear here with who uploaded them and the result.</p>
                </div>
            }
        />
    );
}
