/**
 * File: features/ratings/data.ts
 * Purpose: Reads the ratings (CORE, Step 43): the resident's jobs to rate, the office list, the averages for the staff / vendor lists,
 *          the Ratings report. The API applies the company, the permissions and the data scope.
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import type { ReportResult } from "@/features/reports/types";
import { apiGet } from "@/lib/api";
import { apiQuery } from "@/lib/url-filters";
import type { Average, MyRatings, RatingList, RatingSource, RatingView } from "./types";

export async function getMyRatings(): Promise<MyRatings> {
    return (await apiGet<MyRatings>("/ratings/mine")) ?? { waiting: [], rated: [] };
}

export type RatingFilter = { view?: RatingView; staffId?: string; vendorId?: string };

export async function getRatings(filter: RatingFilter = {}): Promise<RatingList> {
    return (await apiGet<RatingList>(`/ratings${apiQuery(filter)}`)) ?? { rows: [], counts: { all: 0, low: 0, lowOpen: 0 }, average: null, canFollowUp: false, truncated: false };
}

// id → average (only those with a rating)
export async function getAverages(by: "staff" | "vendor"): Promise<Record<string, Average>> {
    const rows = (await apiGet<Average[]>(`/ratings/summary?by=${by}`)) ?? [];
    return Object.fromEntries(rows.map((r) => [r.id, r]));
}

// ---------- Report ----------

export type RatingReportFilters = { from: string; to: string; buildingId?: string; source?: RatingSource | string; staffId?: string; vendorId?: string };
export type RatingReportOptions = { buildings: { id: string; code: string; name: string }[]; staff: { id: string; name: string }[]; vendors: { id: string; name: string }[] };

export async function getRatingReport(filters: RatingReportFilters): Promise<ReportResult | undefined> {
    return apiGet<ReportResult>(`/rating-reports/ratings${apiQuery(filters)}`);
}

export async function getRatingReportOptions(): Promise<RatingReportOptions> {
    return (await apiGet<RatingReportOptions>("/rating-reports/form-options")) ?? { buildings: [], staff: [], vendors: [] };
}
