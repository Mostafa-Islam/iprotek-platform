/**
 * File: features/facilities/reports/data.ts
 * Purpose: Reads the Facility Usage report (Step 37) from the API — numbers computed there, inside the booking scope — and
 *          the lists of its filter bar. A filter the API refuses (400, e.g. more than 366 days) → undefined.
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import { apiGet } from "@/lib/api";
import type { ReportResult } from "@/features/reports/types";

// URL filters of /reports/facility-usage (dates YYYY-MM-DD in the company time zone)
export type UsageFilters = { from: string; to: string; buildingId?: string; facilityId?: string; status?: string };

export type UsageFormOptions = {
    buildings: { id: string; code: string; name: string }[];
    facilities: { id: string; code: string; name: string; buildingId: string; buildingName: string }[];
};

// Filters → query string (empty values left out); also used for the export link
export function usageQuery(filters: UsageFilters): string {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) if (value) params.set(key, value);
    return params.toString();
}

export async function getUsageReport(filters: UsageFilters): Promise<ReportResult | undefined> {
    return apiGet<ReportResult>(`/facility-reports/usage?${usageQuery(filters)}`);
}

export async function getUsageFormOptions(): Promise<UsageFormOptions> {
    return (await apiGet<UsageFormOptions>("/facility-reports/form-options")) ?? { buildings: [], facilities: [] };
}
