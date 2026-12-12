/**
 * File: features/maintenance/dlp-periods/payload.ts
 * Purpose: DLP period form values ↔ API body, and defaultEndDate() for the form's preview
 *          (⚠ same maths as the API's dlp-rules.ts defaultEndDate — handover + N months, same day or the month's last day).
 */
import type { DlpPeriodFormValues } from "./schema";
import type { DlpPeriod } from "./types";

// What POST / PATCH /dlp-periods receive
export type DlpPeriodPayload = {
    buildingId: string;
    levelIds: string[];
    unitIds: string[];
    vendorId: string;
    contractRef: string | null;
    handoverDate: string;
    endDate: string | null; // null = handover + the default months (API)
    retentionAmount: number | null;
    retentionNotes: string | null;
    notes: string | null;
};

export function toDlpPeriodPayload(v: DlpPeriodFormValues): DlpPeriodPayload {
    const some = v.coverage === "some";
    return {
        buildingId: v.buildingId,
        levelIds: some ? v.levelIds : [],
        unitIds: some ? v.unitIds : [],
        vendorId: v.vendorId,
        contractRef: v.contractRef || null,
        handoverDate: v.handoverDate,
        endDate: v.endDate || null,
        retentionAmount: v.retentionAmount === "" ? null : Number(v.retentionAmount),
        retentionNotes: v.retentionNotes || null,
        notes: v.notes || null,
    };
}

export const EMPTY_DLP_PERIOD_VALUES: DlpPeriodFormValues = {
    buildingId: "",
    coverage: "whole",
    levelIds: [],
    unitIds: [],
    vendorId: "",
    contractRef: "",
    handoverDate: "",
    endDate: "",
    retentionAmount: "",
    retentionNotes: "",
    notes: "",
};

// Edit: the period → form values (end date kept as saved)
export function toDlpPeriodFormValues(p: DlpPeriod): DlpPeriodFormValues {
    return {
        buildingId: p.buildingId,
        coverage: p.wholeBuilding ? "whole" : "some",
        levelIds: p.levels.map((l) => l.id),
        unitIds: p.units.map((u) => u.id),
        vendorId: p.vendorId,
        contractRef: p.contractRef ?? "",
        handoverDate: p.handoverDate,
        endDate: p.endDate,
        retentionAmount: p.retentionAmount === null ? "" : String(p.retentionAmount),
        retentionNotes: p.retentionNotes ?? "",
        notes: p.notes ?? "",
    };
}

// "2026-01-31" + 1 month → "2026-02-28" (the month's last day when the day doesn't exist)
export function defaultEndDate(handover: string, months: number): string {
    const [y, m, d] = handover.split("-").map(Number);
    const total = y * 12 + (m - 1) + months;
    const year = Math.floor(total / 12);
    const month = total % 12;
    const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    return `${year}-${String(month + 1).padStart(2, "0")}-${String(Math.min(d, last)).padStart(2, "0")}`;
}
