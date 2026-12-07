"use server";
/**
 * File: features/maintenance/work-requests/actions.ts
 * Purpose: Server Actions for work requests — send (with photos), edit, withdraw, photos,
 *          approve / reject / convert. Photos travel as FormData (Server Action limit 25 MB,
 *          next.config) and are forwarded to the API as multipart; the API checks their real type.
 */
import { revalidatePath } from "next/cache";
import { type ApiResult, apiSend, apiSendForm } from "@/lib/api";
import type { WorkOrderPayload } from "../work-orders/payload";
import type { WorkRequestPayload } from "./payload";

// Pages that show requests (and, after a convert, work orders and assets)
function refresh() {
    revalidatePath("/work-requests", "layout");
}

// Uploads the "photos" entries of the form to one request
async function uploadPhotos(id: string, form: FormData): Promise<ApiResult<unknown> | null> {
    const files = form.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
    if (!files.length) return null;
    const body = new FormData();
    for (const f of files) body.append("photos", f, f.name);
    return apiSendForm(`/work-requests/${id}/photos`, body);
}

// Sends a new request, then its photos. If the photos fail, the request still exists → say so.
export async function createWorkRequest(payload: WorkRequestPayload, photos: FormData): Promise<ApiResult<{ id: string; requestNumber: string; photoError?: string }>> {
    const result = await apiSend<{ id: string; requestNumber: string }>("POST", "/work-requests", payload);
    if (!result.ok) return result;
    const upload = await uploadPhotos(result.data.id, photos);
    refresh();
    return { ok: true, data: { ...result.data, photoError: upload && !upload.ok ? upload.error : undefined } };
}

// Edit own SUBMITTED request (+ new photos)
export async function updateWorkRequest(id: string, payload: WorkRequestPayload, photos: FormData): Promise<ApiResult<unknown>> {
    const result = await apiSend("PATCH", `/work-requests/${id}`, payload);
    if (!result.ok) return result;
    const upload = await uploadPhotos(id, photos);
    refresh();
    return upload && !upload.ok ? upload : result;
}

// Withdraw own SUBMITTED request
export async function cancelWorkRequest(id: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("POST", `/work-requests/${id}/cancel`);
    if (result.ok) refresh();
    return result;
}

export async function deleteWorkRequestPhoto(id: string, photoId: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("DELETE", `/work-requests/${id}/photos/${photoId}`);
    if (result.ok) refresh();
    return result;
}

// ---------- Reviewer ----------

export async function approveWorkRequest(id: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("POST", `/work-requests/${id}/approve`);
    if (result.ok) refresh();
    return result;
}

export async function rejectWorkRequest(id: string, reason: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("POST", `/work-requests/${id}/reject`, { reason });
    if (result.ok) refresh();
    return result;
}

// Creates the work order from the request (API: one transaction, only once → 409 the second time)
export async function convertWorkRequest(id: string, payload: WorkOrderPayload): Promise<ApiResult<{ workOrderId: string; woNumber: string }>> {
    const result = await apiSend<{ workOrderId: string; woNumber: string }>("POST", `/work-requests/${id}/convert`, payload);
    if (result.ok) {
        refresh();
        revalidatePath("/work-orders", "layout");
        revalidatePath("/assets", "layout");
    }
    return result;
}
