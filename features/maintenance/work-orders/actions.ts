"use server";
/**
 * File: features/maintenance/work-orders/actions.ts
 * Purpose: Server Actions for work orders — create, edit, status change, comment, delete.
 *          A status change can flip an asset to / from Under Maintenance, so the asset and
 *          location pages are reloaded too.
 */
import { revalidatePath } from "next/cache";
import { type ApiResult, apiSend } from "@/lib/api";
import type { WorkOrderPayload } from "./payload";
import type { WorkOrderStatus } from "./types";

// Pages that show work orders or asset statuses
function refresh() {
    revalidatePath("/work-orders", "layout");
    revalidatePath("/assets", "layout");
    revalidatePath("/locations", "layout");
}

// New work order (the API gives the next WO-000000 number)
export async function createWorkOrder(payload: WorkOrderPayload): Promise<ApiResult<{ id: string; woNumber: string }>> {
    const result = await apiSend<{ id: string; woNumber: string }>("POST", "/work-orders", payload);
    if (result.ok) refresh();
    return result;
}

// Saves the Edit Work Order form (never the status)
export async function updateWorkOrder(id: string, payload: WorkOrderPayload): Promise<ApiResult<unknown>> {
    const result = await apiSend("PATCH", `/work-orders/${id}`, payload);
    if (result.ok) refresh();
    return result;
}

// Body of POST /work-orders/:id/status
export type StatusChangePayload = {
    status: WorkOrderStatus;
    notes?: string | null;
    signatureName?: string | null;
    laborHours?: number | null;
    laborCost?: number | null;
};

// Start / hold / complete / close / reopen / cancel (the API checks the flow and the permission)
export async function changeWorkOrderStatus(id: string, payload: StatusChangePayload): Promise<ApiResult<unknown>> {
    const result = await apiSend("POST", `/work-orders/${id}/status`, payload);
    if (result.ok) refresh();
    return result;
}

// Comment in the timeline
export async function addWorkOrderComment(id: string, message: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("POST", `/work-orders/${id}/comments`, { message });
    if (result.ok) revalidatePath(`/work-orders/${id}`);
    return result;
}

// Only OPEN or CANCELLED (API → 409 otherwise)
export async function deleteWorkOrder(id: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("DELETE", `/work-orders/${id}`);
    if (result.ok) refresh();
    return result;
}
