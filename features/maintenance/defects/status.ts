/**
 * File: features/maintenance/defects/status.ts
 * Purpose: The defect status flow on the front end — ⚠ the SAME table as the API
 *          (src/maintenance/defects/defect-status.ts; keep both in step). Used to show only the buttons that make sense;
 *          the API still decides. Pure (tested by status.test.mts with node --test).
 */
import type { DefectStatus } from "./types";

export const DEFECT_TRANSITIONS: Record<DefectStatus, readonly DefectStatus[]> = {
    REPORTED: ["ELIGIBLE", "NOT_ELIGIBLE", "CANCELLED"],
    ELIGIBLE: ["SENT", "NOT_ELIGIBLE", "CANCELLED"],
    NOT_ELIGIBLE: ["ELIGIBLE", "CONVERTED", "CANCELLED"],
    SENT: ["INSPECTED", "RECTIFIED", "NOT_ELIGIBLE", "CONVERTED"],
    INSPECTED: ["INSPECTED", "RECTIFIED", "NOT_ELIGIBLE", "CONVERTED"],
    RECTIFIED: ["CLOSED", "REOPENED"],
    REOPENED: ["INSPECTED", "RECTIFIED", "NOT_ELIGIBLE", "CONVERTED"],
    CLOSED: [],
    CONVERTED: [],
    CANCELLED: [],
};

// With the contractor: the target date counts (overdue after it)
export const CONTRACTOR_STATUSES: readonly DefectStatus[] = ["SENT", "INSPECTED", "REOPENED"];

// Before it is sent: details, place and eligibility can still change
export const ASSESSMENT_STATUSES: readonly DefectStatus[] = ["REPORTED", "ELIGIBLE", "NOT_ELIGIBLE"];

// Final: nothing can change any more
export const FINAL_DEFECT_STATUSES: readonly DefectStatus[] = ["CLOSED", "CONVERTED", "CANCELLED"];

export const canMoveDefect = (from: DefectStatus, to: DefectStatus) => DEFECT_TRANSITIONS[from].includes(to);

// A conversion from the contractor's statuses is a back-charge (the contractor pays)
export const isBackCharge = (from: DefectStatus) => CONTRACTOR_STATUSES.includes(from);

// Assess dialog: is this decision an override of the rule? (same rule as the API's assess)
export function isOverride(check: { eligible: boolean; matchingIds: string[] }, eligible: boolean, periodId: string): boolean {
    return eligible ? !check.matchingIds.includes(periodId) : check.eligible;
}

// "YYYY-MM-DD" of today in a time zone (company time zone) — default dates of the dialogs
export function todayIn(tz: string, now: Date = new Date()): string {
    return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

// "2026-12-12" + 7 → "2026-12-19"
export function addDaysIso(iso: string, days: number): string {
    const d = new Date(`${iso}T00:00:00.000Z`);
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
}
