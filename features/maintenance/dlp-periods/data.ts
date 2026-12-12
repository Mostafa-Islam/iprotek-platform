/**
 * File: features/maintenance/dlp-periods/data.ts
 * Purpose: Reads DLP periods from the NestJS API (scope: all / assigned buildings) + adapters API → front-end types,
 *          and the form options. Dates (@db.Date) become "YYYY-MM-DD".
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import { apiGet } from "@/lib/api";
import { apiQuery } from "@/lib/url-filters";
import type { DefectSeverity, DefectStatus } from "../defects/types";
import type { DlpAlert, DlpPeriod, DlpPeriodDetail, DlpPeriodFormOptions, DlpPeriodStatus, DlpState } from "./types";

// GET /dlp-periods → one row (GET /dlp-periods/:id adds its defects)
type ApiDlpPeriod = {
    id: string;
    code: string;
    buildingId: string;
    buildingCode: string;
    buildingName: string;
    vendorId: string;
    vendorCode: string;
    vendorName: string;
    vendorStatus: DlpPeriod["vendorStatus"];
    contractRef: string | null;
    handoverDate: string;
    endDate: string;
    retentionAmount: number | null;
    retentionNotes: string | null;
    notes: string | null;
    status: DlpPeriodStatus;
    closedAt: string | null;
    closedByName: string | null;
    closeNote: string | null;
    levels: { id: string; code: string; name: string }[];
    units: { id: string; number: string }[];
    wholeBuilding: boolean;
    defectCount: number;
    openDefects: number;
    daysLeft: number | null;
    dlpState: DlpState;
    dlpAlert: DlpAlert;
    createdAt: string;
    defects?: {
        id: string;
        defectNumber: string;
        title: string;
        status: DefectStatus;
        severity: DefectSeverity;
        targetDate: string | null;
        reportedOn: string;
        unitNumber: string | null;
        overdue: boolean;
    }[];
};

const opt = <T,>(v: T | null | undefined) => v ?? undefined;
const day = (iso: string) => iso.slice(0, 10);

// API row → front-end DlpPeriod
function toPeriod(p: ApiDlpPeriod): DlpPeriod {
    return {
        id: p.id,
        code: p.code,
        buildingId: p.buildingId,
        buildingCode: p.buildingCode,
        buildingName: p.buildingName,
        vendorId: p.vendorId,
        vendorCode: p.vendorCode,
        vendorName: p.vendorName,
        vendorStatus: p.vendorStatus,
        contractRef: opt(p.contractRef),
        handoverDate: day(p.handoverDate),
        endDate: day(p.endDate),
        retentionAmount: p.retentionAmount,
        retentionNotes: opt(p.retentionNotes),
        notes: opt(p.notes),
        status: p.status,
        closedAt: opt(p.closedAt),
        closedByName: opt(p.closedByName),
        closeNote: opt(p.closeNote),
        levels: p.levels,
        units: p.units,
        wholeBuilding: p.wholeBuilding,
        defectCount: p.defectCount,
        openDefects: p.openDefects,
        daysLeft: p.daysLeft,
        dlpState: p.dlpState,
        dlpAlert: p.dlpAlert,
        createdAt: p.createdAt,
    };
}

// Periods in the user's scope; alert = dashboard links ("ending" / "ended")
export async function getDlpPeriods(filter: { alert?: "ending" | "ended"; buildingId?: string; vendorId?: string } = {}): Promise<DlpPeriod[]> {
    const rows = (await apiGet<ApiDlpPeriod[]>(`/dlp-periods${apiQuery(filter)}`)) ?? [];
    return rows.map(toPeriod);
}

// One period + its defects; undefined → 404 page
export async function getDlpPeriod(id: string): Promise<DlpPeriodDetail | undefined> {
    const row = await apiGet<ApiDlpPeriod>(`/dlp-periods/${id}`);
    if (!row) return undefined;
    return {
        ...toPeriod(row),
        defects: (row.defects ?? []).map((d) => ({ ...d, targetDate: d.targetDate ? day(d.targetDate) : undefined, reportedOn: day(d.reportedOn), unitNumber: opt(d.unitNumber) })),
    };
}

// Buildings / levels / units in scope, ACTIVE contractors, the default length (months)
export async function getDlpPeriodFormOptions(): Promise<DlpPeriodFormOptions | undefined> {
    return apiGet<DlpPeriodFormOptions>("/dlp-periods/form-options");
}
