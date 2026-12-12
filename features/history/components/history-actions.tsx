"use client";
/**
 * File: features/history/components/history-actions.tsx
 * Purpose: Buttons of the History tab: "Export Excel" (only with reports.export — a link to the proxy route with the
 *          same filters; the API logs the export) and "Print" (the browser's print → paper or "Save as PDF").
 */
import { FileSpreadsheet, Printer } from "lucide-react";

type HistoryActionsProps = { exportHref?: string }; // undefined = no reports.export

export default function HistoryActions({ exportHref }: HistoryActionsProps) {
    const secondary = "inline-flex h-10 items-center gap-2 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg";
    return (
        <div className="flex items-center gap-2 print:hidden">
            {exportHref && (
                <a href={exportHref} className={secondary}>
                    <FileSpreadsheet className="size-4" />
                    Export Excel
                </a>
            )}
            <button type="button" onClick={() => window.print()} className={secondary}>
                <Printer className="size-4" />
                Print
            </button>
        </div>
    );
}
