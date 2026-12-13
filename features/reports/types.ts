/**
 * File: features/reports/types.ts
 * Purpose: The ONE report shape every module's reports use (CORE, client-safe; moved here from
 *          features/maintenance/reports/types.ts in Step 37c-1): KPI tiles, bar lists and tables, drawn by
 *          components/report-view.tsx and written to Excel by the API.
 *          ⚠ ReportResult mirrors the API's src/reports/report.types.ts — change both.
 */

// How a value is shown: money = QAR, percent = "85.5 %", hours = "12.3 h" / "7.6 days", date = company time zone
export type ValueType = "text" | "number" | "money" | "percent" | "hours" | "date";

export type ReportKpi = {
    label: string;
    value: number | null;
    type?: ValueType;
    hint?: string;
    tone?: "primary" | "success" | "warning" | "danger" | "purple" | "indigo" | "teal";
};

export type ReportBars = { title: string; type?: ValueType; items: { label: string; value: number }[] };

export type ReportColumn = { key: string; label: string; type?: ValueType; hrefKey?: string };

export type ReportCell = string | number | null;

export type ReportTable = { title: string; description?: string; columns: ReportColumn[]; rows: Record<string, ReportCell>[]; totalRows?: number };

export type ReportResult = {
    key: string; // the report key of its module (e.g. "work-orders")
    title: string;
    generatedAt: string;
    timeZone: string;
    filters: { label: string; value: string }[];
    kpis: ReportKpi[];
    bars: ReportBars[];
    tables: ReportTable[];
};

// The filter bar (components/report-filters.tsx): the dates and the module's own filters, all kept in the URL
export type ReportFilterValues = { from: string; to: string } & Record<string, string | undefined>;

// One "All …" dropdown of the filter bar: the URL key it sets, its plural label and its options
export type ReportSelect = { key: string; label: string; options: { value: string; label: string }[] };
