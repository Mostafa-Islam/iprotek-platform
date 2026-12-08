"use client";
/**
 * File: features/import/components/import-review.tsx
 * Purpose: Step 3 of the import wizard — every row of the uploaded file as the API checked it (nothing saved yet):
 *          totals, an "errors only" filter, the cells (wrong cells in red) and each row's problems.
 *          Codes the API generates (EMP-, AST-…) are NOT shown: they can change until the import, so the
 *          review says "Assigned on import"; the real codes appear in the result.
 *          Buttons: "Import all" (disabled while rows have errors) and "Import valid rows only (N)".
 */
import { useMemo, useState } from "react";
import { CheckCircle2, FileSpreadsheet, ListChecks, TriangleAlert, XCircle } from "lucide-react";
import DataTable from "@/components/ui/data-table/data-table";
import { columnHelper } from "@/components/ui/data-table/features";
import FormattedDate from "@/components/ui/formatted-date";
import StatCard from "@/components/ui/stat-card";
import { cn } from "@/lib/utils";
import type { ImportJob, ImportRow } from "../types";

const col = columnHelper<ImportRow>();

type ImportReviewProps = {
    job: ImportJob;
    codeLabel?: string; // "Employee ID"… when the API generates a code
    pending: boolean;
    onImport: (mode: "all" | "valid-only") => void;
    onUploadAgain: () => void;
};

export default function ImportReview({ job, codeLabel, pending, onImport, onUploadAgain }: ImportReviewProps) {
    const [errorsOnly, setErrorsOnly] = useState(job.errorRows > 0);
    const shown = errorsOnly ? job.rows.filter((r) => r.issues.length > 0) : job.rows;

    // Columns: row number + status, the generated code (if any), the file's columns, the problems
    const columns = useMemo(() => {
        const header = (key: string) => job.columns.find((c) => c.key === key)?.header ?? key;
        return col.columns([
            col.accessor("row", {
                header: () => <span>Row</span>,
                cell: ({ row }) => (
                    <span className="inline-flex items-center gap-1.5 tabular-nums">
                        {row.original.issues.length ? <XCircle className="size-4 text-danger" /> : <CheckCircle2 className="size-4 text-success" />}
                        {row.original.row}
                    </span>
                ),
                meta: { className: "w-20" },
            }),
            ...(codeLabel
                ? [
                      col.display({
                          id: "code",
                          header: () => <span>{codeLabel}</span>,
                          cell: ({ row }) => <span className="text-caption text-ink-3">{row.original.issues.length ? "—" : "Assigned on import"}</span>,
                      }),
                  ]
                : []),
            ...job.columns.map((c) =>
                col.display({
                    id: `cell-${c.key}`,
                    header: () => <span className="whitespace-nowrap">{c.required ? `${c.header} *` : c.header}</span>,
                    cell: ({ row }) => {
                        const value = row.original.cells[c.key] ?? "";
                        const wrong = row.original.issues.some((i) => i.column === c.key);
                        return (
                            <span className={cn("whitespace-nowrap", wrong && "rounded bg-danger-soft px-1.5 py-0.5 font-medium text-danger-ink", !value && !wrong && "text-ink-3")}>
                                {value || (wrong ? "(empty)" : "—")}
                            </span>
                        );
                    },
                })
            ),
            col.display({
                id: "problems",
                header: () => <span>Problems</span>,
                cell: ({ row }) =>
                    row.original.issues.length > 0 && (
                        <ul className="min-w-64 space-y-0.5 text-small text-danger">
                            {row.original.issues.map((i, n) => (
                                <li key={n}>
                                    {i.column && <span className="font-semibold">{header(i.column)}: </span>}
                                    {i.message}
                                </li>
                            ))}
                        </ul>
                    ),
            }),
        ]);
    }, [job.columns, codeLabel]);

    return (
        <div className="space-y-5">
            {/* ---------- Totals ---------- */}
            <div className="grid gap-4 sm:grid-cols-3">
                <StatCard icon={FileSpreadsheet} label="Rows in the file" value={job.totalRows} caption={job.fileName} />
                <StatCard icon={CheckCircle2} label="Ready to import" value={job.validRows} tone="success" caption="Every rule checked — nothing saved yet" />
                <StatCard icon={TriangleAlert} label="With errors" value={job.errorRows} tone={job.errorRows ? "danger" : "success"} caption={job.errorRows ? "Fix them in Excel and upload again, or skip them" : "No problems found"} />
            </div>

            {/* ---------- Filter + expiry ---------- */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-small font-medium text-ink-2">
                    <input type="checkbox" checked={errorsOnly} onChange={(e) => setErrorsOnly(e.target.checked)} className="size-4 accent-primary-600" />
                    Errors only ({job.errorRows})
                </label>
                <p className="text-caption text-ink-3">
                    This preview is kept until <FormattedDate value={job.expiresAt} time /> — import before then or upload again.
                </p>
            </div>

            <DataTable
                columns={columns}
                data={shown}
                getRowId={(r) => String(r.row)}
                showTips={false}
                pageSize={25}
                rowClassName={(r) => (r.issues.length ? "bg-danger-soft/40" : undefined)}
                emptyState={
                    <div className="flex flex-col items-center gap-2">
                        <ListChecks className="size-8 text-ink-3" />
                        <p className="font-medium text-ink">No rows with errors</p>
                    </div>
                }
            />

            {/* ---------- Actions ---------- */}
            <div className="flex flex-wrap items-center justify-end gap-3">
                <button type="button" onClick={onUploadAgain} disabled={pending} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg disabled:opacity-60">
                    Upload another file
                </button>
                {job.errorRows > 0 && (
                    <button
                        type="button"
                        onClick={() => onImport("valid-only")}
                        disabled={pending || job.validRows === 0}
                        className="h-10 rounded-control border border-primary-500 bg-surface px-5 font-medium text-primary-700 hover:bg-primary-50 disabled:opacity-60"
                    >
                        Import valid rows only ({job.validRows})
                    </button>
                )}
                <button
                    type="button"
                    onClick={() => onImport("all")}
                    disabled={pending || job.errorRows > 0}
                    title={job.errorRows > 0 ? "Fix the rows with errors first, or import the valid rows only" : undefined}
                    className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60"
                >
                    Import all ({job.totalRows})
                </button>
            </div>
        </div>
    );
}
