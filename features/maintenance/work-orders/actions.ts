"use server";
/**
 * File: features/maintenance/work-orders/actions.ts
 * Purpose: Server Actions for work orders — create, edit, status change, checklist tick, comment, delete,
 *          photos (before / after / other — FormData, checked by the API's magic bytes), and parts used (issue / return — they change stock, so the parts pages are reloaded too).
 *          A status change can flip an asset to / from Under Maintenance, so the asset and
 *          location pages are reloaded too.
 */
import { revalidatePath } from "next/cache";
import { type ApiResult, apiSend, apiSendForm } from "@/lib/api";
import type { WorkOrderPayload } from "./payload";
import type { WorkOrderPhotoKind, WorkOrderStatus } from "./types";

// Pages that show work orders or asset statuses
function refresh() {
    revalidatePath("/work-orders", "layout");
    revalidatePath("/assets", "layout");
    revalidatePath("/locations", "layout");
    revalidatePath("/parts", "layout"); // cancel returns parts to stock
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

// Ticks / unticks a checklist item (finished work orders → 409)
export async function setWorkOrderTask(id: string, taskId: string, done: boolean): Promise<ApiResult<unknown>> {
    const result = await apiSend("PATCH", `/work-orders/${id}/tasks/${taskId}`, { done });
    if (result.ok) revalidatePath(`/work-orders/${id}`);
    return result;
}

// Comment in the timeline
export async function addWorkOrderComment(id: string, message: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("POST", `/work-orders/${id}/comments`, { message });
    if (result.ok) revalidatePath(`/work-orders/${id}`);
    return result;
}

// Issues a part from a store (409 "Only 3 pcs left in Main Store"; finished work order → 409)
export async function issueWorkOrderPart(id: string, payload: { partId: string; storeId: string; quantity: number }): Promise<ApiResult<unknown>> {
    const result = await apiSend("POST", `/work-orders/${id}/parts`, payload);
    if (result.ok) refresh();
    return result;
}

// Returns all or some of a line to the store it came from
export async function returnWorkOrderPart(id: string, lineId: string, quantity: number): Promise<ApiResult<unknown>> {
    const result = await apiSend("POST", `/work-orders/${id}/parts/${lineId}/return`, { quantity });
    if (result.ok) refresh();
    return result;
}

// Adds photos of one kind ("photos" entries of the form); finished work order → 409, wrong file → 400
export async function uploadWorkOrderPhotos(id: string, kind: WorkOrderPhotoKind, form: FormData): Promise<ApiResult<{ count: number }>> {
    const body = new FormData();
    body.append("kind", kind);
    for (const f of form.getAll("photos")) if (f instanceof File && f.size > 0) body.append("photos", f, f.name);
    const result = await apiSendForm<{ count: number }>(`/work-orders/${id}/photos`, body);
    if (result.ok) revalidatePath(`/work-orders/${id}`);
    return result;
}

// Removes a photo (the uploader or work-orders.edit; only while open → 409)
export async function deleteWorkOrderPhoto(id: string, photoId: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("DELETE", `/work-orders/${id}/photos/${photoId}`);
    if (result.ok) revalidatePath(`/work-orders/${id}`);
    return result;
}

// Only OPEN or CANCELLED (API → 409 otherwise)
export async function deleteWorkOrder(id: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("DELETE", `/work-orders/${id}`);
    if (result.ok) refresh();
    return result;
}
