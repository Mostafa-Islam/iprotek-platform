/**
 * File: features/maintenance/work-orders/types.ts
 * Purpose: Types for work orders (Maintenance module). Status / priority values are the same as
 *          the API enums. FormOptions = what GET /work-orders/form-options returns (lists limited
 *          to the user's data scope + the company's work-order settings).
 */
import type { WorkOrderSettings } from "@/features/settings/schema";
import type { CategoryColor } from "../types";

export const WO_STATUSES = ["OPEN", "IN_PROGRESS", "ON_HOLD", "COMPLETED", "CLOSED", "CANCELLED"] as const;
export type WorkOrderStatus = (typeof WO_STATUSES)[number];

export const WO_PRIORITIES = ["LOW", "MEDIUM", "HIGH", "URGENT"] as const;
export type WorkOrderPriority = (typeof WO_PRIORITIES)[number];

// One row of the timeline
export type WorkOrderActivity = {
    id: string;
    type: "CREATED" | "UPDATED" | "STATUS_CHANGED" | "ASSIGNED" | "COMMENT";
    message: string;
    actorName: string;      // "System" for automation (asset status)
    createdAt: string;
};

export type WorkOrder = {
    id: string;
    woNumber: string;       // WO-000001
    title: string;
    description?: string;
    categoryId?: string;
    categoryName?: string;
    categoryColor?: CategoryColor;
    priority?: WorkOrderPriority; // empty when the setting makes it optional / disabled
    status: WorkOrderStatus;
    // Where
    buildingId: string;
    buildingName: string;
    levelId?: string;
    levelName?: string;
    unitId?: string;
    unitNumber?: string;
    assetId?: string;
    assetCode?: string;
    assetName?: string;
    dueDate?: string;       // "YYYY-MM-DD"
    overdue: boolean;       // computed by the API (company time zone)
    // Who
    requesterResidentId?: string;
    requesterName?: string; // typed name
    requesterDisplay?: string; // resident name or typed name
    assignees: { id: string; name: string; employeeId: string }[];
    createdByName?: string;
    closedByName?: string;
    // Progress
    startedAt?: string;
    completedAt?: string;
    closedAt?: string;
    laborHours?: number;
    laborCost?: number;     // QAR
    completionNotes?: string;
    signatureName?: string;
    createdAt: string;
    updatedAt: string;
    activity?: WorkOrderActivity[]; // detail page only
    request?: { id: string; requestNumber: string }; // converted from this work request
};

// GET /work-orders/form-options
export type WorkOrderFormOptions = {
    settings: WorkOrderSettings;
    myStaffId: string | null;
    buildings: { id: string; code: string; name: string }[];
    levels: { id: string; buildingId: string; code: string; name: string; order: number }[];
    units: { id: string; buildingId: string; levelId: string; number: string; code: string; name: string; category: "unit" | "area"; rawType: string }[];
    staff: { id: string; employeeId: string; name: string; jobTitle: string; skills: string[] }[];
    categories: { id: string; name: string; color: CategoryColor }[];
    assets: { id: string; assetCode: string; name: string; buildingId: string; levelId?: string; unitId?: string; status: string }[];
    residents: { id: string; name: string; buildingId: string; unitId: string; unitNumber: string }[];
};

// What the work-orders pages may do (from the user's permissions)
export type WorkOrderPermissions = { create: boolean; edit: boolean; delete: boolean; approve: boolean };
