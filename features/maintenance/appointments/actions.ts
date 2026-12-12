"use server";
/**
 * File: features/maintenance/appointments/actions.ts
 * Purpose: Server Actions for tenant appointments (Step 35): office — book (new visit), schedule / reschedule, confirm
 *          by phone, done, no access, cancel, contact / notes; resident — confirm, ask for another time.
 *          The API checks the flow, the times and the permissions; a technician clash comes back as an error starting
 *          with "Visit clash:" — the dialog then offers "Save anyway" (allowClash: true).
 *          No access can put the work order on hold, so the work-order pages are reloaded with the visit pages.
 */
import { revalidatePath } from "next/cache";
import { type ApiResult, apiSend } from "@/lib/api";

// Pages that show visits (work orders, the Appointments page, the resident's page, dashboard, unit history)
function refresh() {
    revalidatePath("/work-orders", "layout");
    revalidatePath("/appointments");
    revalidatePath("/my-appointments");
    revalidatePath("/dashboard");
    revalidatePath("/locations", "layout");
}

// Run one API call, reload on success
async function send(method: "POST" | "PATCH", path: string, body: unknown): Promise<ApiResult<unknown>> {
    const result = await apiSend(method, path, body);
    if (result.ok) refresh();
    return result;
}

// A time window in the company time zone ("2026-12-14", "09:00", "11:00")
export type WindowPayload = { date: string; start: string; end: string; confirmed: boolean; allowClash: boolean };

// New visit for a work order: to book (no time) or with a time at once
export async function createAppointment(workOrderId: string, body: Partial<WindowPayload> & { contactResidentId?: string | null; notes?: string | null }) {
    return send("POST", `/work-orders/${workOrderId}/appointments`, body);
}

// Book a time, or move it (reschedule)
export async function scheduleAppointment(id: string, body: WindowPayload & { note?: string | null }) {
    return send("POST", `/appointments/${id}/schedule`, body);
}

// The office confirms the proposed time for the resident (phone call)
export async function confirmAppointment(id: string, note?: string | null) {
    return send("POST", `/appointments/${id}/confirm`, { note: note || null });
}

// The visit happened
export async function markAppointmentDone(id: string, note?: string | null) {
    return send("POST", `/appointments/${id}/done`, { note: note || null });
}

// Nobody let the technician in (reason required) → a new visit to book; IN_PROGRESS work order → on hold
export async function markNoAccess(id: string, reason: string) {
    return send("POST", `/appointments/${id}/no-access`, { reason });
}

export async function cancelAppointment(id: string, reason: string) {
    return send("POST", `/appointments/${id}/cancel`, { reason });
}

// Contact person / office notes of an open visit
export async function updateAppointment(id: string, body: { contactResidentId?: string | null; notes?: string | null }) {
    return send("PATCH", `/appointments/${id}`, body);
}

// ---------- Resident (My appointments) ----------

export async function confirmMyAppointment(id: string) {
    return send("POST", `/my-appointments/${id}/confirm`, {});
}

export async function requestAnotherTime(id: string, note: string) {
    return send("POST", `/my-appointments/${id}/request-change`, { note });
}
