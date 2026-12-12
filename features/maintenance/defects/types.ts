/**
 * File: features/maintenance/defects/types.ts
 * Purpose: Types for DLP defects (Step 36, Maintenance module): defects found after handover, checked against the
 *          contractor's DLP period (eligibility = THE API rule, defect-rules.ts), sent to the contractor, inspected jointly,
 *          rectified and verified — or converted into a work order. Values are the same as the API enums.
 */
import type { CategoryColor } from "../types";
import type { WorkOrderStatus } from "../work-orders/types";
import type { WorkRequestPhoto } from "../work-requests/types";

export const DEFECT_STATUSES = ["REPORTED", "ELIGIBLE", "NOT_ELIGIBLE", "SENT", "INSPECTED", "RECTIFIED", "REOPENED", "CLOSED", "CONVERTED", "CANCELLED"] as const;
export type DefectStatus = (typeof DEFECT_STATUSES)[number];

export const DEFECT_SEVERITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"] as const;
export type DefectSeverity = (typeof DEFECT_SEVERITIES)[number];

export const DEFECT_SOURCES = ["STAFF", "RESIDENT", "INSPECTION"] as const;
export type DefectSource = (typeof DEFECT_SOURCES)[number];

export const DEFECT_PHOTO_KINDS = ["REPORTED", "INSPECTION", "RECTIFIED"] as const;
export type DefectPhotoKind = (typeof DEFECT_PHOTO_KINDS)[number];

export const INSPECTION_ACTIONS = ["RECTIFY", "NOT_LIABLE"] as const;
export type InspectionAction = (typeof INSPECTION_ACTIONS)[number];

// Photo limits (same as the API)
export const MAX_DEFECT_PHOTOS = 20;
export const MAX_DEFECT_PHOTO_MB = 5;

// Override / back-charge reasons need this many characters (API: OVERRIDE_REASON_MIN)
export const OVERRIDE_REASON_MIN = 10;

export type Defect = {
    id: string;
    defectNumber: string; // DEF-000001
    title: string;
    description: string;
    categoryId?: string;
    categoryName?: string;
    categoryColor?: CategoryColor;
    severity: DefectSeverity;
    status: DefectStatus;
    buildingId: string;
    buildingCode: string;
    buildingName: string;
    levelId?: string;
    levelName?: string;
    unitId?: string;
    unitNumber?: string;
    source: DefectSource;
    reporterStaffId?: string;
    reporterResidentId?: string;
    reporterName: string;
    reportedOn: string; // "YYYY-MM-DD" — decides eligibility
    reportedById?: string;
    ruleEligible: boolean; // what the rule said when last checked
    ruleReason: string;
    eligible: boolean | null; // the office's decision (null = not assessed)
    eligibilityOverridden: boolean;
    eligibilityReason?: string;
    assessedAt?: string;
    assessedByName?: string;
    dlpPeriod?: { id: string; code: string; endDate: string; vendorName: string };
    vendorId?: string;
    vendorName?: string; // the contractor it was sent to
    sentAt?: string;
    targetDate?: string; // "YYYY-MM-DD"
    rectifiedAt?: string;
    rectificationNote?: string;
    closedAt?: string;
    closedByName?: string;
    reopenCount: number;
    backCharge: boolean;
    cancelReason?: string;
    workOrder?: { id: string; woNumber: string; status: WorkOrderStatus };
    request?: { id: string; requestNumber: string };
    photoCount: number;
    inspectionCount: number;
    overdue: boolean; // computed by the API (company time zone)
    createdAt: string;
    updatedAt: string;
};

export type DefectPhoto = {
    id: string;
    kind: DefectPhotoKind;
    inspectionId?: string;
    fileName: string;
    mimeType: string;
    size: number;
    uploadedById?: string;
    uploadedByName: string;
    createdAt: string;
};

export type DefectInspection = {
    id: string;
    inspectedOn: string; // "YYYY-MM-DD"
    attendees: string[];
    contractorRep?: string;
    findings: string;
    agreedAction: InspectionAction;
    targetDate?: string;
    recordedByName: string;
    createdAt: string;
    photoIds: string[];
};

export type DefectActivity = {
    id: string;
    type: "CREATED" | "UPDATED" | "STATUS_CHANGED" | "INSPECTION" | "PHOTO" | "COMMENT";
    message: string;
    actorName: string;
    createdAt: string;
};

// Before sending: the rule's answer now + every period of the building (the office may pick one)
export type EligibilityCheck = {
    eligible: boolean;
    reason: string;
    matchingIds: string[];
    periods: { id: string; code: string; vendorName: string; handoverDate: string; endDate: string; status: "ACTIVE" | "CLOSED" }[];
};

export type DefectDetail = Defect & {
    photos: DefectPhoto[];
    inspections: DefectInspection[];
    activity: DefectActivity[];
    requestPhotos: WorkRequestPhoto[];
    eligibilityCheck: EligibilityCheck | null;
};

// GET /defects/form-options
export type DefectFormOptions = {
    buildings: { id: string; code: string; name: string }[];
    levels: { id: string; buildingId: string; code: string; name: string; order: number }[];
    units: { id: string; buildingId: string; levelId: string; number: string; code: string; name: string; category: "unit" | "area"; rawType: string }[];
    categories: { id: string; name: string; color: CategoryColor }[];
    staff: { id: string; name: string; employeeId: string }[];
    residents: { id: string; name: string; buildingId: string; unitId: string }[];
    myStaffId: string | null;
    targetDays: Record<DefectSeverity, number>; // setting "defects"
    requireInspectionBeforeRectified: boolean;
};

// GET /defects/eligibility → the rule's answer for the form
export type EligibilityPreview = { eligible: boolean; reason: string; periods: { id: string; code: string; vendorName: string; endDate: string }[] };

// What the user may do on the defect pages
export type DefectPermissions = { create: boolean; edit: boolean; approve: boolean; delete: boolean; convert: boolean };
