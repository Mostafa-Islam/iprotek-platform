"use client";
/**
 * File: features/reports/components/report-actions.tsx
 * Purpose: CORE (every module's reports; moved from features/maintenance/reports/ in Step 37c-1).
 *          Header buttons of a report: "Export Excel" (only with reports.export — a link to the proxy route, same
 *          filters; the API logs the export) and "Print" (the browser's print dialog → paper or "Save as PDF";
 *          the page has print styles).
 */
import { FileSpreadsheet, Printer } from "lucide-react";

type ReportActionsProps = { exportHref?: string }; // undefined = no reports.export

export default function ReportActions({ exportHref }: ReportActionsProps) {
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
