/**
 * File: features/maintenance/reports/data.ts
 * Purpose: Reads the Maintenance reports from the API (numbers computed there, inside the user's data scope) and
 *          the lists of the filter bar. A filter the API refuses (400, e.g. more than 366 days) → undefined.
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import { apiGet } from "@/lib/api";
import type { ReportResult } from "@/features/reports/types";
import type { ReportFilters, ReportFormOptions, ReportKey } from "./types";

// Filters → query string (empty values left out); also used for the export link
export function reportQuery(filters: ReportFilters): string {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) if (value) params.set(key, value);
    return params.toString();
}

// One report (undefined = the API refused the filters)
export async function getReport(key: ReportKey, filters: ReportFilters): Promise<ReportResult | undefined> {
    return apiGet<ReportResult>(`/reports/${key}?${reportQuery(filters)}`);
}

// Buildings / categories / technicians / contractors for the filter bar
export async function getReportFormOptions(): Promise<ReportFormOptions> {
    return (await apiGet<ReportFormOptions>("/reports/form-options")) ?? { buildings: [], categories: [], technicians: [], contractors: [] };
}
