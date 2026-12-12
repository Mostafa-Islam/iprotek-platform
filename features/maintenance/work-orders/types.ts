/**
 * File: features/maintenance/work-orders/types.ts
 * Purpose: Types for work orders (Maintenance module). Status / priority values are the same as
 *          the API enums. FormOptions = what GET /work-orders/form-options returns (lists limited
 *          to the user's data scope + the company's work-order settings).
 */
import type { WorkOrderSettings } from "@/features/settings/schema";
import type { CategoryColor } from "../types";
import type { PartUnit } from "../parts/types";
import type { WorkRequestPhoto } from "../work-requests/types";
import type { AppointmentStatus } from "../appointments/types";

export const WO_STATUSES = ["OPEN", "IN_PROGRESS", "ON_HOLD", "COMPLETED", "CLOSED", "CANCELLED"] as const;
export type WorkOrderStatus = (typeof WO_STATUSES)[number];

export const WO_PRIORITIES = ["LOW", "MEDIUM", "HIGH", "URGENT"] as const;
export type WorkOrderPriority = (typeof WO_PRIORITIES)[number];

// One checklist item (copied from a PPM plan)
export type WorkOrderTask = {
    id: string;
    title: string;
    done: boolean;
    doneAt?: string;
    doneByName?: string;
};

// One "Parts used" line (cost frozen when issued; returns go back to the same store)
export type WorkOrderPartLine = {
    id: string;
    part: { id: string; partCode: string; name: string; unit: PartUnit };
    storeId: string;
    storeName: string;
    quantity: number;          // issued
    returnedQuantity: number;
    returnable: number;        // issued − returned
    unitCost: number;          // QAR at issue time
    cost: number;              // still used × unitCost
    issuedAt: string;
    issuedByName: string;
};

// Photos (Step 29): same kinds as the API enum; limits same as the API (it checks the real bytes)
export const WO_PHOTO_KINDS = ["BEFORE", "AFTER", "OTHER"] as const;
export type WorkOrderPhotoKind = (typeof WO_PHOTO_KINDS)[number];
export const MAX_WO_PHOTOS = 10;
export const MAX_WO_PHOTO_MB = 5;

export type WorkOrderPhoto = {
    id: string;
    kind: WorkOrderPhotoKind;
    fileName: string;
    mimeType: string;
    size: number;
    uploadedById?: string;  // the uploader may delete it while the work order is open
    uploadedByName: string;
    createdAt: string;
};

// One row of the timeline
export type WorkOrderActivity = {
    id: string;
    type: "CREATED" | "UPDATED" | "STATUS_CHANGED" | "ASSIGNED" | "COMMENT" | "PHOTO";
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
    request?: { id: string; requestNumber: string; photos?: WorkRequestPhoto[] }; // converted from this work request (photos: detail only)
    defect?: { id: string; defectNumber: string; backCharge: boolean }; // converted from a DLP defect (Step 36, detail only)
    photos?: WorkOrderPhoto[];  // detail page only
    // PPM
    ppmPlan?: { id: string; planNumber: string; title: string }; // generated from this plan
    ppmPreviousOpen: boolean;   // the plan's previous work order was still open when this one was made
    ppmAssets: { id: string; assetCode: string; name: string }[]; // SINGLE-mode PPM work order: all its assets
    estimatedMinutes?: number;
    taskCount: number;          // checklist items (list)
    tasks?: WorkOrderTask[];    // detail page only
    // Vendor + parts
    vendor?: { id: string; vendorCode: string; name: string }; // external contractor
    partsCost: number;          // QAR: Σ (issued − returned) × cost at issue
    totalCost: number;          // labor cost + parts cost
    parts?: WorkOrderPartLine[]; // detail page only
    // The open tenant visit (Step 35): "Visit" chip in the list, start warning on the detail page
    visit?: { id: string; status: AppointmentStatus; startsAt?: string; endsAt?: string; changeRequested: boolean };
};

// GET /work-orders/:id/parts-options → parts that can be issued now (ACTIVE, stock in ACTIVE stores)
export type IssuablePart = {
    id: string;
    partCode: string;
    name: string;
    unit: PartUnit;
    unitCost: number;
    stock: { storeId: string; storeName: string; quantity: number }[];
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
    vendors: { id: string; vendorCode: string; name: string; serviceIds: string[] }[]; // ACTIVE vendors
};

// What the work-orders pages may do (from the user's permissions)
export type WorkOrderPermissions = { create: boolean; edit: boolean; delete: boolean; approve: boolean };
