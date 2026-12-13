/**
 * File: features/reports/components/report-view.tsx
 * Purpose: CORE (every module's reports; moved from features/maintenance/reports/ in Step 37c-1).
 *          Draws ANY report from the API's ReportResult: print header (title, filters, generated time), KPI tiles,
 *          CSS bar lists and plain tables (every row, links to records) — the same data the Excel export writes.
 *          A server component (no JavaScript in the browser); prints as it looks.
 */
import Link from "next/link";
import BarList from "@/components/ui/bar-list";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { formatValue } from "../format";
import type { ReportKpi, ReportResult, ReportTable } from "../types";

// KPI tile colors (design tokens)
const TONE: Record<NonNullable<ReportKpi["tone"]>, string> = {
    primary: "border-primary-100 from-primary-50 text-primary-700",
    success: "border-success-line from-success-soft text-success-ink",
    warning: "border-warning-line from-warning-soft text-warning-ink",
    danger: "border-danger-line from-danger-soft text-danger-ink",
    purple: "border-purple-soft from-purple-soft text-purple",
    indigo: "border-indigo-soft from-indigo-soft text-indigo",
    teal: "border-teal-soft from-teal-soft text-teal",
};

export default function ReportView({ report }: { report: ReportResult }) {
    const tz = report.timeZone;

    return (
        <div className="space-y-6">
            {/* ---------- Print header (only on paper) ---------- */}
            <div className="hidden print:block">
                <h1 className="text-h2 font-bold text-ink">{report.title}</h1>
                <p className="text-small text-ink-2">
                    {report.filters.map((f) => `${f.label}: ${f.value}`).join(" · ")} · Generated {formatDateTime(report.generatedAt, tz)}
                </p>
            </div>

            {/* ---------- KPI tiles ---------- */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6 print:grid-cols-3">
                {report.kpis.map((k) => (
                    <div key={k.label} className={cn("break-inside-avoid rounded-card border bg-linear-to-br to-surface p-4 shadow-card", TONE[k.tone ?? "primary"])}>
                        <p className="text-small font-medium text-ink-2">{k.label}</p>
                        <p className="mt-1 text-h2 font-bold text-ink tabular-nums">{formatValue(k.value, k.type, tz)}</p>
                        {k.hint && <p className="mt-1 text-caption">{k.hint}</p>}
                    </div>
                ))}
            </div>

            {/* ---------- Bars ---------- */}
            {report.bars.length > 0 && (
                <div className="grid gap-4 lg:grid-cols-2 print:grid-cols-2">
                    {report.bars.map((b) => (
                        <BarList
                            key={b.title}
                            title={b.title}
                            max={b.type === "percent" ? 100 : undefined}
                            items={b.items.map((i) => ({ label: i.label, value: i.value, display: formatValue(i.value, b.type ?? "number", tz) }))}
                        />
                    ))}
                </div>
            )}

            {/* ---------- Tables ---------- */}
            {report.tables.map((t) => (
                <ReportTableCard key={t.title} table={t} tz={tz} />
            ))}

            <p className="text-caption text-ink-3 print:hidden">
                Generated {formatDateTime(report.generatedAt, tz)} ({tz}) · {report.filters.map((f) => `${f.label}: ${f.value}`).join(" · ")}
            </p>
        </div>
    );
}

// One table: every row (the API cuts at 1,000 and says so), numbers aligned to the end, links to the records
function ReportTableCard({ table, tz }: { table: ReportTable; tz: string }) {
    const numeric = (type?: string) => type && type !== "text" && type !== "date";

    return (
        <section className="overflow-hidden rounded-card border border-border bg-surface shadow-card print:break-inside-auto">
            <div className="border-b border-border bg-primary-50/50 px-5 py-3">
                <h3 className="font-semibold text-ink">{table.title}</h3>
                {table.description && <p className="text-caption text-ink-3">{table.description}</p>}
            </div>
            {table.rows.length === 0 ? (
                <p className="px-5 py-8 text-center text-small text-ink-3">Nothing for these filters.</p>
            ) : (
                <div className="overflow-x-auto print:overflow-visible">
                    <table className="w-full text-small">
                        <thead>
                            <tr className="border-b border-border bg-bg/60">
                                {table.columns.map((c) => (
                                    <th key={c.key} className={cn("px-4 py-2.5 text-overline font-semibold uppercase tracking-wider whitespace-nowrap text-ink-3", numeric(c.type) ? "text-end" : "text-start")}>
                                        {c.label}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {table.rows.map((row, i) => (
                                <tr key={i} className="break-inside-avoid border-b border-border last:border-0">
                                    {table.columns.map((c) => {
                                        const text = formatValue(row[c.key] ?? null, c.type, tz);
                                        const href = c.hrefKey ? row[c.hrefKey] : null;
                                        return (
                                            <td key={c.key} className={cn("px-4 py-2", numeric(c.type) ? "text-end tabular-nums" : "text-start")}>
                                                {typeof href === "string" ? (
                                                    <Link href={href} className="font-mono font-semibold text-primary-600 hover:underline print:text-ink print:no-underline">
                                                        {text}
                                                    </Link>
                                                ) : (
                                                    text
                                                )}
                                            </td>
                                        );
                                    })}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
            {table.totalRows && (
                <p className="border-t border-border px-5 py-2 text-caption text-ink-3">
                    Showing {table.rows.length} of {table.totalRows} rows — narrow the filters to see the rest.
                </p>
            )}
        </section>
    );
}
