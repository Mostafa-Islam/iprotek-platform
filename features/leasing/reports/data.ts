/**
 * File: features/leasing/reports/data.ts
 * Purpose: Reads the 3 Leasing reports (Step 38c) and the 4 rent reports (Step 39, /rent-reports, rent.view) from the API — numbers computed there, inside the user's scope — and the
 *          lists of their filter bar. A filter the API refuses (400, e.g. more than 366 days) → undefined.
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import { apiGet } from "@/lib/api";
import type { ReportResult } from "@/features/reports/types";

const RENT_REPORT_KEYS = ["rent-collection", "arrears-aging", "cheque-register", "deposits-held"] as const;
export const LEASING_REPORT_KEYS = ["occupancy", "lease-expiry", "pipeline", ...RENT_REPORT_KEYS] as const;
export type LeasingReportKey = (typeof LEASING_REPORT_KEYS)[number];

// Rent reports have their own routes and permissions (rent.view / rent.export)
export const isRentReport = (key: LeasingReportKey) => (RENT_REPORT_KEYS as readonly string[]).includes(key);

// URL filters of /reports/<key> (dates YYYY-MM-DD in the company time zone; occupancy ignores them)
export type LeasingReportFilters = { from: string; to: string; buildingId?: string; kind?: string; source?: string; officerId?: string; status?: string };

export type LeasingReportOptions = {
    buildings: { id: string; code: string; name: string }[];
    officers: { id: string; name: string }[];
    sources: { value: string; label: string }[];
    statuses: { value: string; label: string }[]; // cheque-register
};

// Filters → query string (empty values left out); also used for the export link
export function leasingReportQuery(filters: LeasingReportFilters): string {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) if (value) params.set(key, value);
    return params.toString();
}

export async function getLeasingReport(key: LeasingReportKey, filters: LeasingReportFilters): Promise<ReportResult | undefined> {
    return apiGet<ReportResult>(`/${isRentReport(key) ? "rent" : "leasing"}-reports/${key}?${leasingReportQuery(filters)}`);
}

export async function getLeasingReportOptions(key: LeasingReportKey): Promise<LeasingReportOptions> {
    const options = await apiGet<Partial<LeasingReportOptions>>(`/${isRentReport(key) ? "rent" : "leasing"}-reports/form-options`);
    return { buildings: [], officers: [], sources: [], statuses: [], ...options };
}
