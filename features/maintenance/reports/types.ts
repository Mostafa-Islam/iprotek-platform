/**
 * File: features/maintenance/reports/types.ts
 * Purpose: Types of the Maintenance reports (client-safe).
 *          ⚠ ReportResult mirrors the API's src/maintenance/reports/report.types.ts — change both.
 */

export type ReportKey = "work-orders" | "technicians" | "ppm" | "assets" | "parts" | "work-requests" | "defects";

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
    key: ReportKey;
    title: string;
    generatedAt: string;
    timeZone: string;
    filters: { label: string; value: string }[];
    kpis: ReportKpi[];
    bars: ReportBars[];
    tables: ReportTable[];
};

// Filters (URL search params of /reports/<key>; dates YYYY-MM-DD in the company time zone)
export type ReportFilters = {
    from: string;
    to: string;
    buildingId?: string;
    categoryId?: string;
    status?: string;
    staffId?: string;
    vendorId?: string; // contractor (defects report, Step 36)
    period?: "week" | "month";
};

// GET /reports/form-options (inside the user's scope)
export type ReportFormOptions = {
    buildings: { id: string; code: string; name: string }[];
    categories: { id: string; name: string; type: "ASSET" | "PART" | "WORK_ORDER" | "PM" | "DEFECT" }[];
    technicians: { id: string; name: string; employeeId: string }[];
    contractors: { id: string; name: string; vendorCode: string }[]; // vendors with a DLP period (Step 36)
};
