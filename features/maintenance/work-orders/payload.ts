/**
 * File: features/maintenance/work-orders/payload.ts
 * Purpose: Work-order form values ↔ API body.
 *          - toWorkOrderPayload: form → POST / PATCH body ("" → null; disabled fields → null,
 *            the API ignores them anyway; requester = only the chosen kind)
 *          - emptyWorkOrderValues (optionally preset: asset page) / toWorkOrderFormValues (edit)
 */
import type { WorkOrderSettings } from "@/features/settings/schema";
import type { WorkOrderFormValues } from "./schema";
import type { WorkOrder, WorkOrderPriority } from "./types";

// What POST /work-orders and PATCH /work-orders/:id receive
export type WorkOrderPayload = {
    title: string;
    description: string | null;
    categoryId: string | null;
    priority: WorkOrderPriority | null;
    buildingId: string;
    levelId: string | null;
    unitId: string | null;
    assetId: string | null;
    dueDate: string | null;
    requesterResidentId: string | null;
    requesterName: string | null;
    assigneeIds: string[];
    vendorId: string | null;
};

// Form values → API body
export function toWorkOrderPayload(v: WorkOrderFormValues, settings: WorkOrderSettings): WorkOrderPayload {
    const on = (key: keyof WorkOrderSettings["fields"]) => settings.fields[key] !== "disabled";
    const requesterOn = on("requester");
    return {
        title: v.title,
        description: on("description") ? v.description || null : null,
        categoryId: on("category") ? v.categoryId || null : null,
        priority: on("priority") ? v.priority || null : null,
        buildingId: v.buildingId,
        levelId: v.levelId || null,
        unitId: v.levelId && v.unitId ? v.unitId : null, // a unit always goes with its level
        assetId: on("asset") ? v.assetId || null : null,
        dueDate: on("dueDate") ? v.dueDate || null : null,
        requesterResidentId: requesterOn && v.requesterType === "resident" ? v.requesterResidentId || null : null,
        requesterName: requesterOn && v.requesterType === "name" ? v.requesterName || null : null,
        assigneeIds: v.assigneeIds,
        vendorId: on("vendor") ? v.vendorId || null : null,
    };
}

// A place chosen in advance (Add from the asset page)
export type WorkOrderPreset = { buildingId: string; levelId?: string; unitId?: string; assetId?: string };

// Start values of the Add form
export function emptyWorkOrderValues(preset?: WorkOrderPreset): WorkOrderFormValues {
    return {
        title: "",
        description: "",
        categoryId: "",
        priority: "",
        buildingId: preset?.buildingId ?? "",
        levelId: preset?.levelId ?? "",
        unitId: preset?.unitId ?? "",
        assetId: preset?.assetId ?? "",
        dueDate: "",
        requesterType: "resident",
        requesterResidentId: "",
        requesterName: "",
        assigneeIds: [],
        vendorId: "",
    };
}

// Existing work order → Edit form values
export function toWorkOrderFormValues(w: WorkOrder): WorkOrderFormValues {
    return {
        title: w.title,
        description: w.description ?? "",
        categoryId: w.categoryId ?? "",
        priority: w.priority ?? "",
        buildingId: w.buildingId,
        levelId: w.levelId ?? "",
        unitId: w.unitId ?? "",
        assetId: w.assetId ?? "",
        dueDate: w.dueDate ?? "",
        requesterType: w.requesterName ? "name" : "resident",
        requesterResidentId: w.requesterResidentId ?? "",
        requesterName: w.requesterName ?? "",
        assigneeIds: w.assignees.map((a) => a.id),
        vendorId: w.vendor?.id ?? "",
    };
}
