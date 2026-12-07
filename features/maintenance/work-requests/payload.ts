/**
 * File: features/maintenance/work-requests/payload.ts
 * Purpose: Work-request form values ↔ API body, and request → Add Work Order form values (Convert).
 */
import type { WorkOrderFormValues } from "../work-orders/schema";
import { emptyWorkOrderValues } from "../work-orders/payload";
import type { WorkOrderPriority } from "../work-orders/types";
import type { WorkRequestFormValues } from "./schema";
import type { WorkRequest } from "./types";

// What POST / PATCH /work-requests receive
export type WorkRequestPayload = {
    title: string;
    description: string;
    categoryId: string | null;
    priority: WorkOrderPriority | null;
    buildingId: string;
    levelId: string | null;
    unitId: string | null;
};

export function toWorkRequestPayload(v: WorkRequestFormValues): WorkRequestPayload {
    return {
        title: v.title,
        description: v.description,
        categoryId: v.categoryId || null,
        priority: v.priority || null,
        buildingId: v.buildingId,
        levelId: v.levelId || null,
        unitId: v.levelId && v.unitId ? v.unitId : null, // a unit always goes with its level
    };
}

// Start values of the Send form (a resident: their own unit)
export function emptyWorkRequestValues(defaults?: { buildingId: string; levelId: string; unitId: string } | null): WorkRequestFormValues {
    return {
        title: "",
        description: "",
        categoryId: "",
        priority: "",
        buildingId: defaults?.buildingId ?? "",
        levelId: defaults?.levelId ?? "",
        unitId: defaults?.unitId ?? "",
    };
}

// Existing request → Edit form values
export function toWorkRequestFormValues(r: WorkRequest): WorkRequestFormValues {
    return {
        title: r.title,
        description: r.description,
        categoryId: r.categoryId ?? "",
        priority: r.priority ?? "",
        buildingId: r.buildingId,
        levelId: r.levelId ?? "",
        unitId: r.unitId ?? "",
    };
}

// Convert: the Add Work Order form starts with the request's data and its requester
export function workOrderValuesFromRequest(r: WorkRequest): WorkOrderFormValues {
    return {
        ...emptyWorkOrderValues({ buildingId: r.buildingId, levelId: r.levelId, unitId: r.unitId }),
        title: r.title,
        description: `${r.description}\n\n(From request ${r.requestNumber} by ${r.requesterName})`,
        categoryId: r.categoryId ?? "",
        priority: r.priority ?? "",
        // A resident → linked as the requester; anyone else → their name typed in
        requesterType: r.requesterResidentId ? "resident" : "name",
        requesterResidentId: r.requesterResidentId ?? "",
        requesterName: r.requesterResidentId ? "" : r.requesterName,
    };
}
