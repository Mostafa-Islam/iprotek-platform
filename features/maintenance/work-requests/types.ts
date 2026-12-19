/**
 * File: features/maintenance/work-requests/types.ts
 * Purpose: Types for work requests (Maintenance module): problems reported by requesters (residents,
 *          staff with a login), reviewed by managers (approve / reject / convert to a work order).
 *          Status values are the same as the API enum.
 */
import type { CategoryColor } from "../types";
import type { DefectStatus } from "../defects/types";
import type { WorkOrderPriority, WorkOrderStatus } from "../work-orders/types";

export const WR_STATUSES = ["SUBMITTED", "APPROVED", "REJECTED", "CONVERTED", "CANCELLED"] as const;
export type WorkRequestStatus = (typeof WR_STATUSES)[number];

// Photo limits (same as the API)
export const MAX_PHOTOS = 5;
export const MAX_PHOTO_MB = 5;

export type WorkRequestPhoto = { id: string; fileName: string; mimeType: string; size: number; createdAt: string };

// What the requester may follow of the linked work order (no work-order permission needed)
export type LinkedWorkOrder = {
    id: string;
    woNumber: string;
    status: WorkOrderStatus;
    startedAt?: string;
    completedAt?: string;
    closedAt?: string;
    completionNotes?: string;
    updatedAt?: string;
};

// What the requester may follow of the DLP defect it became (Step 36 — no contractor, notes or eligibility details)
export type LinkedDefect = {
    id: string;
    defectNumber: string;
    status: DefectStatus;
    targetDate?: string; // "YYYY-MM-DD"
    rectifiedAt?: string;
    closedAt?: string;
    updatedAt?: string;
};

export type WorkRequest = {
    id: string;
    requestNumber: string;  // WR-000001
    title: string;
    description: string;
    categoryId?: string;
    categoryName?: string;
    categoryColor?: CategoryColor;
    priority?: WorkOrderPriority;
    status: WorkRequestStatus;
    kind: "PROBLEM" | "ENQUIRY"; // a question for the office isn't a repair (Step 44)
    source: "PORTAL" | "OFFICE" | "ASSISTANT" | "WHATSAPP";
    buildingId: string;
    buildingName: string;
    levelId?: string;
    levelName?: string;
    unitId?: string;
    unitNumber?: string;
    requestedById?: string; // the requester's login → "mine"
    requesterName: string;
    requesterResidentId?: string;
    requesterStaffId?: string;
    reviewedByName?: string;
    reviewedAt?: string;
    rejectionReason?: string;
    workOrder?: LinkedWorkOrder;
    defect?: LinkedDefect; // converted into a DLP defect instead (Step 36)
    dlp?: { eligible: boolean; reason: string }; // detail, reviewers who may make defects: the DLP rule for its place
    photoCount: number;
    photos?: WorkRequestPhoto[]; // detail only
    createdAt: string;
    updatedAt: string;
};

// GET /work-requests/form-options
export type WorkRequestFormOptions = {
    buildings: { id: string; code: string; name: string }[];
    levels: { id: string; buildingId: string; code: string; name: string; order: number }[];
    units: { id: string; buildingId: string; levelId: string; number: string; code: string; name: string; category: "unit" | "area"; rawType: string }[];
    categories: { id: string; name: string; color: CategoryColor }[];
    defaults: { buildingId: string; levelId: string; unitId: string } | null; // a resident's own unit
    requesterKind: "resident" | "staff" | "admin";
};

// What the user may do on the work-request pages
export type WorkRequestPermissions = { view: boolean; create: boolean; approve: boolean; convert: boolean; toDefect?: boolean };
