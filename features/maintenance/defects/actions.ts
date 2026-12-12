"use server";
/**
 * File: features/maintenance/defects/actions.ts
 * Purpose: Server Actions for DLP defects — report (with photos), edit, the live DLP check of the form, the flow
 *          (assess, send, joint inspection (+ photos), rectified (+ photos), verify & close, reopen, cancel, convert to a
 *          work order), comments, photos, delete, and a work request → defect. Photos travel as FormData (Server Action
 *          limit 25 MB) and go to the API as multipart; the API checks their real type. The API decides every rule.
 */
import { revalidatePath } from "next/cache";
import { type ApiResult, apiGet, apiSend, apiSendForm } from "@/lib/api";
import { apiQuery } from "@/lib/url-filters";
import type { WorkOrderPayload } from "../work-orders/payload";
import type { DefectFromRequestPayload, DefectPayload } from "./payload";
import type { DefectPhotoKind, EligibilityPreview, InspectionAction } from "./types";

// Pages that show defects (+ the periods' open counts and the dashboard)
function refresh() {
    revalidatePath("/defects", "layout");
    revalidatePath("/dlp-periods", "layout");
    revalidatePath("/dashboard");
}

// Sends the "photos" entries of a form to one defect (kind + optional inspection); null when there are none
async function uploadPhotos(id: string, kind: DefectPhotoKind, form: FormData, inspectionId?: string): Promise<ApiResult<unknown> | null> {
    const files = form.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
    if (!files.length) return null;
    const body = new FormData();
    body.append("kind", kind);
    if (inspectionId) body.append("inspectionId", inspectionId);
    for (const f of files) body.append("photos", f, f.name);
    return apiSendForm(`/defects/${id}/photos`, body);
}

// A step that worked, but whose photos failed → say so (the step stays done)
const withPhotoError = <T,>(result: ApiResult<T>, upload: ApiResult<unknown> | null): ApiResult<T> =>
    upload && !upload.ok ? { ok: false, error: `Saved, but the photos failed: ${upload.error}` } : result;

// ---------- Create / edit ----------

// Reports a defect, then its photos (kind REPORTED). If the photos fail, the defect still exists → say so.
export async function createDefect(payload: DefectPayload, photos: FormData): Promise<ApiResult<{ id: string; defectNumber: string; photoError?: string }>> {
    const result = await apiSend<{ id: string; defectNumber: string }>("POST", "/defects", payload);
    if (!result.ok) return result;
    const upload = await uploadPhotos(result.data.id, "REPORTED", photos);
    refresh();
    return { ok: true, data: { ...result.data, photoError: upload && !upload.ok ? upload.error : undefined } };
}

export async function updateDefect(id: string, payload: DefectPayload): Promise<ApiResult<unknown>> {
    const result = await apiSend("PATCH", `/defects/${id}`, payload);
    if (result.ok) refresh();
    return result;
}

// The form's live DLP check (place + reported date) — undefined when the place isn't valid yet
export async function previewEligibility(query: { buildingId: string; levelId?: string; unitId?: string; reportedOn: string }): Promise<EligibilityPreview | undefined> {
    return apiGet<EligibilityPreview>(`/defects/eligibility${apiQuery(query)}`);
}

// ---------- Flow ----------

export async function assessDefect(id: string, body: { eligible: boolean; dlpPeriodId: string | null; reason: string | null }): Promise<ApiResult<unknown>> {
    const result = await apiSend("POST", `/defects/${id}/assess`, body);
    if (result.ok) refresh();
    return result;
}

export async function sendDefect(id: string, body: { targetDate: string; note: string | null }): Promise<ApiResult<unknown>> {
    const result = await apiSend("POST", `/defects/${id}/send`, body);
    if (result.ok) refresh();
    return result;
}

// One joint inspection, then its photos (kind INSPECTION, linked to it)
export async function addDefectInspection(
    id: string,
    body: { inspectedOn: string; attendees: string[]; contractorRep: string | null; findings: string; agreedAction: InspectionAction; targetDate: string | null },
    photos: FormData,
): Promise<ApiResult<unknown>> {
    const result = await apiSend<{ inspectionId: string }>("POST", `/defects/${id}/inspections`, body);
    if (!result.ok) return result;
    const upload = await uploadPhotos(id, "INSPECTION", photos, result.data.inspectionId);
    refresh();
    return withPhotoError(result, upload);
}

// The contractor says it is fixed, then the "rectified" photos
export async function rectifyDefect(id: string, note: string, photos: FormData): Promise<ApiResult<unknown>> {
    const result = await apiSend("POST", `/defects/${id}/rectify`, { note: note || null });
    if (!result.ok) return result;
    const upload = await uploadPhotos(id, "RECTIFIED", photos);
    refresh();
    return withPhotoError(result, upload);
}

export async function closeDefect(id: string, note: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("POST", `/defects/${id}/close`, { note: note || null });
    if (result.ok) refresh();
    return result;
}

export async function reopenDefect(id: string, body: { reason: string; targetDate: string }): Promise<ApiResult<unknown>> {
    const result = await apiSend("POST", `/defects/${id}/reopen`, body);
    if (result.ok) refresh();
    return result;
}

export async function cancelDefect(id: string, reason: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("POST", `/defects/${id}/cancel`, { reason });
    if (result.ok) refresh();
    return result;
}

// Creates the work order from the defect (API: one transaction, only once → 409 the second time)
export async function convertDefect(id: string, payload: WorkOrderPayload, backChargeReason: string | null): Promise<ApiResult<{ workOrderId: string; woNumber: string }>> {
    const result = await apiSend<{ workOrderId: string; woNumber: string }>("POST", `/defects/${id}/convert`, { ...payload, backChargeReason });
    if (result.ok) {
        refresh();
        revalidatePath("/work-orders", "layout");
    }
    return result;
}

export async function addDefectComment(id: string, message: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("POST", `/defects/${id}/comments`, { message });
    if (result.ok) revalidatePath(`/defects/${id}`);
    return result;
}

// ---------- Photos / delete ----------

export async function uploadDefectPhotos(id: string, kind: DefectPhotoKind, form: FormData): Promise<ApiResult<unknown>> {
    const result = (await uploadPhotos(id, kind, form)) ?? { ok: false as const, error: "Choose at least one photo" };
    if (result.ok) revalidatePath(`/defects/${id}`);
    return result;
}

export async function deleteDefectPhoto(id: string, photoId: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("DELETE", `/defects/${id}/photos/${photoId}`);
    if (result.ok) revalidatePath(`/defects/${id}`);
    return result;
}

// Only REPORTED / CANCELLED and not from a request (409)
export async function deleteDefect(id: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("DELETE", `/defects/${id}`);
    if (result.ok) refresh();
    return result;
}

// ---------- Work request → defect ----------

// The reviewer converts a request into a defect (place under DLP); reporter + date come from the request
export async function convertRequestToDefect(requestId: string, payload: DefectFromRequestPayload): Promise<ApiResult<{ defectId: string; defectNumber: string }>> {
    const result = await apiSend<{ defectId: string; defectNumber: string }>("POST", `/work-requests/${requestId}/convert-to-defect`, payload);
    if (result.ok) {
        refresh();
        revalidatePath("/work-requests", "layout");
    }
    return result;
}
