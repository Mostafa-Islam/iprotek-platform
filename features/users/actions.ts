"use server";
/**
 * File: features/users/actions.ts
 * Purpose: Server Actions for users (residents) — send the form data to the NestJS API.
 *          Every change can flip a unit between occupied and vacant, so the Locations pages
 *          are reloaded too (lists, building detail, unit detail).
 *          Step 34: resident documents (upload one file with its details, edit details, delete).
 */
import { revalidatePath } from "next/cache";
import { activationUrl } from "@/features/auth/activation";
import { type ApiResult, apiSend, apiSendForm } from "@/lib/api";
import type { ResidentPayload } from "./payload";
import type { ResidentDocumentFormValues } from "./schema";

// Pages that show residents or occupancy
function refresh() {
    revalidatePath("/users", "layout"); // the list and the detail pages
    revalidatePath("/admins"); // deactivate / delete can lock a portal login
    revalidatePath("/locations", "layout");
}

// Adds a resident to a unit
export async function createResident(payload: ResidentPayload): Promise<ApiResult<{ id: string }>> {
    const result = await apiSend<{ id: string }>("POST", "/residents", payload);
    if (result.ok) refresh();
    return result;
}

// Saves the Edit User form (the type can't change)
export async function updateResident(id: string, payload: ResidentPayload): Promise<ApiResult<unknown>> {
    const result = await apiSend("PATCH", `/residents/${id}`, payload);
    if (result.ok) refresh();
    return result;
}

// Activate / deactivate (moved out). moveOutDate: the day they left (deactivate only; empty = today)
export async function setResidentStatus(id: string, status: "ACTIVE" | "INACTIVE", moveOutDate?: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("PATCH", `/residents/${id}/status`, { status, ...(status === "INACTIVE" && moveOutDate ? { moveOutDate } : {}) });
    if (result.ok) refresh();
    return result;
}

// Deletes a resident
export async function deleteResident(id: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("DELETE", `/residents/${id}`);
    if (result.ok) refresh();
    return result;
}

// ---------- Portal access (login with the Requester role → work requests) ----------

// Gives a login with this role. activationUrl = null when an old login with a password is simply re-activated.
export async function grantResidentPortalAccess(id: string, roleId: string): Promise<ApiResult<{ activationUrl: string | null }>> {
    const result = await apiSend<{ activationToken: string | null }>("POST", `/residents/${id}/portal-access`, { roleId });
    if (!result.ok) return result;
    revalidatePath("/users", "layout"); // list + detail pages
    revalidatePath("/admins");
    const token = result.data.activationToken;
    return { ok: true, data: { activationUrl: token ? activationUrl(token) : null } };
}

// New link for a login that was never activated (the old link stops working)
export async function resendResidentPortalLink(id: string): Promise<ApiResult<{ activationUrl: string }>> {
    const result = await apiSend<{ activationToken: string }>("POST", `/residents/${id}/portal-access/resend`, {});
    if (!result.ok) return result;
    return { ok: true, data: { activationUrl: activationUrl(result.data.activationToken) } };
}

// The login becomes inactive (kept, so their name stays on their requests)
export async function removeResidentPortalAccess(id: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("DELETE", `/residents/${id}/portal-access`);
    if (result.ok) {
        revalidatePath("/users", "layout"); // list + detail pages
        revalidatePath("/admins");
    }
    return result;
}

// ---------- Documents (Step 34: resident-documents.edit, checked by the API) ----------

// Pages that show documents: the resident (list badges, detail page) and the dashboard ("Documents expiring")
function refreshDocuments() {
    revalidatePath("/users", "layout");
    revalidatePath("/dashboard");
}

// Form values → the API's details ("" → not given; applyLease only when ticked)
const documentDetails = (v: ResidentDocumentFormValues) => ({
    kind: v.kind,
    title: v.title || null,
    issueDate: v.issueDate || null,
    expiryDate: v.expiryDate || null,
    stayId: v.stayId || null,
    applyLease: v.applyLease,
});

// Uploads ONE document: the file + its details as multipart text fields (the API checks the bytes)
export async function uploadResidentDocument(residentId: string, form: FormData, values: ResidentDocumentFormValues): Promise<ApiResult<unknown>> {
    const file = form.get("file");
    const body = new FormData();
    if (file instanceof File && file.size > 0) body.append("file", file, file.name);
    for (const [key, value] of Object.entries(documentDetails(values))) if (value !== null) body.append(key, String(value));
    const result = await apiSendForm(`/residents/${residentId}/documents`, body, "The file is too large — at most 10 MB");
    if (result.ok) {
        refreshDocuments();
        if (values.applyLease) refresh(); // the lease dates changed
    }
    return result;
}

// Changes the details of one document (the file stays)
export async function updateResidentDocument(residentId: string, docId: string, values: ResidentDocumentFormValues): Promise<ApiResult<unknown>> {
    const result = await apiSend("PATCH", `/residents/${residentId}/documents/${docId}`, documentDetails(values));
    if (result.ok) refreshDocuments();
    return result;
}

// Deletes one document (the API removes the stored file after the commit)
export async function deleteResidentDocument(residentId: string, docId: string): Promise<ApiResult<unknown>> {
    const result = await apiSend("DELETE", `/residents/${residentId}/documents/${docId}`);
    if (result.ok) refreshDocuments();
    return result;
}
