/**
 * File: features/leasing/reports/data.ts
 * Purpose: Reads the 3 Leasing reports (Step 38c) from the API — numbers computed there, inside the user's scope — and the
 *          lists of their filter bar. A filter the API refuses (400, e.g. more than 366 days) → undefined.
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import { apiGet } from "@/lib/api";
import type { ReportResult } from "@/features/reports/types";

export const LEASING_REPORT_KEYS = ["occupancy", "lease-expiry", "pipeline"] as const;
export type LeasingReportKey = (typeof LEASING_REPORT_KEYS)[number];

// URL filters of /reports/<key> (dates YYYY-MM-DD in the company time zone; occupancy ignores them)
export type LeasingReportFilters = { from: string; to: string; buildingId?: string; kind?: string; source?: string; officerId?: string };

export type LeasingReportOptions = {
    buildings: { id: string; code: string; name: string }[];
    officers: { id: string; name: string }[];
    sources: { value: string; label: string }[];
};

// Filters → query string (empty values left out); also used for the export link
export function leasingReportQuery(filters: LeasingReportFilters): string {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) if (value) params.set(key, value);
    return params.toString();
}

export async function getLeasingReport(key: LeasingReportKey, filters: LeasingReportFilters): Promise<ReportResult | undefined> {
    return apiGet<ReportResult>(`/leasing-reports/${key}?${leasingReportQuery(filters)}`);
}

export async function getLeasingReportOptions(): Promise<LeasingReportOptions> {
    return (await apiGet<LeasingReportOptions>("/leasing-reports/form-options")) ?? { buildings: [], officers: [], sources: [] };
}
