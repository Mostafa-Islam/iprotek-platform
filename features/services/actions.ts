"use server";
/**
 * File: features/services/actions.ts
 * Purpose: Server Actions of the Resident Services module (Step 43): the catalogue, service requests (office, technicians, residents), the
 *          move-in / move-out forms (save, photos, signatures, close, damages). The API checks every rule; its message is shown as it is.
 */
import { revalidatePath } from "next/cache";
import { type ApiResult, apiGet, apiSend, apiSendForm } from "@/lib/api";
import type { InspectionPayload, ServicePayload } from "./schema";
import type { InspectionKind, Party, Slots } from "./types";

// Pages of the module + the unit page (warning) and the dashboard
function refresh() {
    for (const p of ["/services", "/service-requests", "/inspections", "/my-services", "/order-service", "/dashboard", "/locations/units"]) revalidatePath(p, "layout");
}

async function send<T = unknown>(method: "POST" | "PATCH" | "DELETE", path: string, body?: unknown): Promise<ApiResult<T>> {
    const result = await apiSend<T>(method, path, body);
    if (result.ok) refresh();
    return result;
}

async function upload<T = unknown>(path: string, form: FormData, tooLarge?: string): Promise<ApiResult<T>> {
    const result = await apiSendForm<T>(path, form, tooLarge);
    if (result.ok) refresh();
    return result;
}

// Only the real files of one field
function files(form: FormData, field: string): FormData {
    const body = new FormData();
    for (const f of form.getAll(field)) if (f instanceof File && f.size > 0) body.append(field, f, f.name);
    return body;
}

// ---------- Catalogue ----------

export async function saveService(id: string | undefined, payload: ServicePayload) {
    return id ? send<{ id?: string; code?: string }>("PATCH", `/services/${id}`, payload) : send<{ id?: string; code?: string }>("POST", "/services", payload);
}

export async function deleteService(id: string) {
    return send("DELETE", `/services/${id}`);
}

// One image (multipart "file")
export async function uploadServiceImage(id: string, form: FormData) {
    return upload(`/services/${id}/image`, files(form, "file"), "The image is too large — at most 5 MB");
}

export async function removeServiceImage(id: string) {
    return send("DELETE", `/services/${id}/image`);
}

// The free times of one day (the office's order dialog asks when the service or the date changes)
export async function readSlots(serviceId: string, date: string): Promise<Slots | undefined> {
    return apiGet<Slots>(`/services/${serviceId}/slots?from=${encodeURIComponent(date)}&days=1`);
}

// ---------- Service requests (office, technicians) ----------

type Order = { serviceId: string; date: string; start: string; notes: string | null; carPlate: string | null; parkingSpot: string | null };
type Ordered = { id: string; code: string; status: string };

export async function orderForResident(body: Order & { residentId: string; officeNotes: string | null }) {
    return send<Ordered>("POST", "/service-requests", body);
}

// approve · reject {reason} · assign {staffId | vendorId} · start · done {notes} · charge {charged} · cancel {reason}
export async function moveRequest(id: string, step: "approve" | "reject" | "assign" | "start" | "done" | "charge" | "cancel", body: object = {}) {
    return send("POST", `/service-requests/${id}/${step}`, body);
}

export async function saveOfficeNotes(id: string, officeNotes: string) {
    return send("PATCH", `/service-requests/${id}`, { officeNotes: officeNotes || null });
}

export async function uploadRequestPhotos(id: string, form: FormData) {
    return upload(`/service-requests/${id}/photos`, files(form, "photos"));
}

export async function deleteRequestPhoto(id: string, photoId: string) {
    return send("DELETE", `/service-requests/${id}/photos/${photoId}`);
}

// ---------- Residents ----------

export async function orderService(body: Order) {
    return send<Ordered>("POST", "/my-services", body);
}

export async function cancelMyRequest(id: string) {
    return send("POST", `/my-services/${id}/cancel`);
}

// ---------- Move-in / move-out forms ----------

export async function createInspection(stayId: string, kind: InspectionKind) {
    return send<{ id: string; code: string }>("POST", "/inspections", { stayId, kind });
}

export async function saveInspection(id: string, payload: InspectionPayload) {
    return send("PATCH", `/inspections/${id}`, payload);
}

export async function uploadFormPhotos(id: string, target: { itemId: string } | { meterId: string }, form: FormData) {
    const body = files(form, "photos");
    for (const [key, value] of Object.entries(target)) body.append(key, value);
    return upload(`/inspections/${id}/photos`, body);
}

export async function deleteFormPhoto(id: string, photoId: string) {
    return send("DELETE", `/inspections/${id}/photos/${photoId}`);
}

// The drawn signature (PNG) + who signed; the second one closes the form
export async function signInspection(id: string, party: Party, name: string, form: FormData) {
    const body = files(form, "file");
    body.append("party", party);
    body.append("name", name);
    return upload<{ closed: boolean }>(`/inspections/${id}/signatures`, body, "The signature is too large — clear it and sign again");
}

export async function clearSignatures(id: string) {
    return send("DELETE", `/inspections/${id}/signatures`);
}

export async function closeUnsigned(id: string, reason: string) {
    return send("POST", `/inspections/${id}/close-unsigned`, { reason });
}

export async function cancelInspection(id: string, reason: string) {
    return send("POST", `/inspections/${id}/cancel`, { reason });
}

// ---------- Damages ----------

export async function sendDeduction(id: string, itemId: string, body: { amount: number; reason: string }) {
    const result = await send<{ contractCode: string }>("POST", `/inspections/${id}/items/${itemId}/deduction`, body);
    if (result.ok) revalidatePath("/contracts", "layout"); // the deposit card suggests it
    return result;
}

export async function sendWorkOrder(id: string, itemId: string, body: { title: string; description: string | null; categoryId: string | null; priority: string | null }) {
    const result = await send<{ workOrderId: string; woNumber: string }>("POST", `/inspections/${id}/items/${itemId}/work-order`, body);
    if (result.ok) revalidatePath("/work-orders", "layout");
    return result;
}
