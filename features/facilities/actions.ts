"use server";
/**
 * File: features/facilities/actions.ts
 * Purpose: Server Actions of the Facility Booking module (Step 37): facilities (create, edit, delete, photos), bookings
 *          (office: book for a resident, approve, reject, cancel, completed, no-show, office notes; residents: book, cancel),
 *          closures (add, cancel / keep the bookings they cover, remove) and blocked units. The API checks every rule
 *          (scope, booking rules, capacity under a lock → 409 "already booked") and its message is shown as it is.
 */
import { revalidatePath } from "next/cache";
import { type ApiResult, apiSend, apiSendForm } from "@/lib/api";
import type { ClosurePayload, FacilityPayload, OfficeBookingPayload } from "./payload";

// Pages that show facilities / bookings (the dashboard and the unit / building history later)
function refresh() {
    revalidatePath("/facilities", "layout");
    revalidatePath("/bookings", "layout");
    revalidatePath("/book", "layout");
    revalidatePath("/my-bookings");
    revalidatePath("/dashboard");
}

// Run one API call, reload on success
async function send<T = unknown>(method: "POST" | "PATCH" | "DELETE", path: string, body?: unknown): Promise<ApiResult<T>> {
    const result = await apiSend<T>(method, path, body);
    if (result.ok) refresh();
    return result;
}

// ---------- Facilities ----------

export async function createFacility(payload: FacilityPayload) {
    return send<{ id: string; code: string }>("POST", "/facilities", payload);
}

export async function updateFacility(id: string, payload: FacilityPayload) {
    return send("PATCH", `/facilities/${id}`, payload);
}

// Only without bookings (409 → deactivate instead)
export async function deleteFacility(id: string) {
    return send("DELETE", `/facilities/${id}`);
}

// Photos (multipart "photos"; the API checks the bytes, 5 MB each, 10 per facility)
export async function uploadFacilityPhotos(facilityId: string, form: FormData): Promise<ApiResult<{ count: number }>> {
    const body = new FormData();
    for (const f of form.getAll("photos")) if (f instanceof File && f.size > 0) body.append("photos", f, f.name);
    const result = await apiSendForm<{ count: number }>(`/facilities/${facilityId}/photos`, body);
    if (result.ok) refresh();
    return result;
}

export async function setFacilityMainPhoto(facilityId: string, photoId: string) {
    return send("POST", `/facilities/${facilityId}/photos/${photoId}/main`);
}

export async function deleteFacilityPhoto(facilityId: string, photoId: string) {
    return send("DELETE", `/facilities/${facilityId}/photos/${photoId}`);
}

// ---------- Bookings (office) ----------

// For a current resident (CONFIRMED at once); overrideReason needs facilities.approve
export async function createBookingForResident(payload: OfficeBookingPayload) {
    return send<{ id: string; code: string; status: string }>("POST", "/bookings", payload);
}

export async function approveBooking(id: string, note?: string | null) {
    return send("POST", `/bookings/${id}/approve`, { note: note || null });
}

export async function rejectBooking(id: string, reason: string) {
    return send("POST", `/bookings/${id}/reject`, { reason });
}

export async function cancelBooking(id: string, reason: string) {
    return send("POST", `/bookings/${id}/cancel`, { reason });
}

export async function completeBooking(id: string, note?: string | null) {
    return send("POST", `/bookings/${id}/complete`, { note: note || null });
}

export async function markNoShow(id: string, note?: string | null) {
    return send("POST", `/bookings/${id}/no-show`, { note: note || null });
}

export async function updateBookingNotes(id: string, officeNotes: string) {
    return send("PATCH", `/bookings/${id}`, { officeNotes: officeNotes || null });
}

// ---------- Residents ----------

export async function bookFacility(body: { facilityId: string; date: string; start: string; end: string; guests: number; notes: string | null }) {
    return send<{ id: string; code: string; status: "REQUESTED" | "CONFIRMED" }>("POST", "/my-bookings", body);
}

export async function cancelMyBooking(id: string) {
    return send("POST", `/my-bookings/${id}/cancel`);
}

// ---------- Closures ----------

export async function createClosure(payload: ClosurePayload) {
    return send<{ id: string; flagged: number }>("POST", "/facility-closures", payload);
}

// The bookings a closure covers: cancel them (the note = the reason) or keep them
export async function resolveClosure(id: string, action: "cancel" | "keep", note: string) {
    return send<{ count: number }>("POST", `/facility-closures/${id}/resolve`, { action, note });
}

export async function deleteClosure(id: string) {
    return send("DELETE", `/facility-closures/${id}`);
}

// ---------- Blocked units (defaulters hook) ----------

export async function blockUnit(unitId: string, reason: string) {
    return send("POST", "/facility-unit-blocks", { unitId, reason });
}

export async function unblockUnit(id: string) {
    return send("DELETE", `/facility-unit-blocks/${id}`);
}
