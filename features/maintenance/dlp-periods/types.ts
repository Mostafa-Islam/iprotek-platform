/**
 * File: features/maintenance/dlp-periods/types.ts
 * Purpose: Types for DLP periods (Step 36, Maintenance module): the Defect Liability Period after handover in which a
 *          contractor (a Vendor) must fix defects — per building, optionally only some levels / units.
 *          State / alert come from the API (dlp-rules.ts: "ending" ≤ 60 days, "ended" = still ACTIVE after the end date).
 */
import type { DefectSeverity, DefectStatus } from "../defects/types";

export type DlpPeriodStatus = "ACTIVE" | "CLOSED";
export type DlpState = "upcoming" | "active" | "ending" | "ended" | "closed";
export type DlpAlert = "ending" | "ended" | null;

export type DlpPeriod = {
    id: string;
    code: string; // DLP-0001
    buildingId: string;
    buildingCode: string;
    buildingName: string;
    vendorId: string;
    vendorCode: string;
    vendorName: string; // the responsible contractor
    vendorStatus: "ACTIVE" | "INACTIVE" | "PENDING";
    contractRef?: string;
    handoverDate: string; // "YYYY-MM-DD"
    endDate: string; // "YYYY-MM-DD", last day included
    retentionAmount: number | null; // QAR, information only
    retentionNotes?: string;
    notes?: string;
    status: DlpPeriodStatus;
    closedAt?: string;
    closedByName?: string;
    closeNote?: string;
    levels: { id: string; code: string; name: string }[]; // empty + no units = the whole building
    units: { id: string; number: string }[];
    wholeBuilding: boolean;
    defectCount: number;
    openDefects: number;
    daysLeft: number | null; // null when CLOSED
    dlpState: DlpState;
    dlpAlert: DlpAlert;
    createdAt: string;
};

// One defect on the period page
export type PeriodDefect = {
    id: string;
    defectNumber: string;
    title: string;
    status: DefectStatus;
    severity: DefectSeverity;
    targetDate?: string;
    reportedOn: string;
    unitNumber?: string;
    overdue: boolean;
};

export type DlpPeriodDetail = DlpPeriod & { defects: PeriodDefect[] };

// GET /dlp-periods/form-options
export type DlpPeriodFormOptions = {
    buildings: { id: string; code: string; name: string }[];
    levels: { id: string; buildingId: string; code: string; name: string }[];
    units: { id: string; buildingId: string; levelId: string; number: string; category: "UNIT" | "AREA" }[];
    vendors: { id: string; vendorCode: string; name: string }[];
    defaultDlpMonths: number; // setting "defects"
};

// What the user may do on the DLP periods pages
export type DlpPeriodPermissions = { create: boolean; edit: boolean; delete: boolean };
