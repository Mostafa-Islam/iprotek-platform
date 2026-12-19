"use server";
/**
 * File: features/privileges/actions.ts
 * Purpose: Server Actions of the Privileges module (Step 44): tiers, cards, partners, offers, classes; the residents' bookings; the
 *          partner's page (no login: the link's token is the key). The API checks every rule; its message is shown as it is.
 */
import { revalidatePath } from "next/cache";
import { type ApiResult, API_URL, apiGet, apiSend, apiSendForm, forwardedFor } from "@/lib/api";
import type { Attendees, Clash, RedeemCheck, RedeemPage } from "./types";
import type { ClassPayload, toOfferPayload, toPartnerPayload, toTierPayload } from "./schema";

function refresh() {
    for (const p of ["/privileges", "/classes", "/my-classes", "/my-card"]) revalidatePath(p, "layout");
}

async function send<T = unknown>(method: "POST" | "PATCH" | "DELETE", path: string, body?: unknown): Promise<ApiResult<T>> {
    const result = await apiSend<T>(method, path, body);
    if (result.ok) refresh();
    return result;
}

async function picture(path: string, form: FormData): Promise<ApiResult<unknown>> {
    const file = form.get("file");
    const body = new FormData();
    if (file instanceof File && file.size > 0) body.append("file", file, file.name);
    const result = await apiSendForm(path, body, "The picture is too large — at most 3 MB");
    if (result.ok) refresh();
    return result;
}

// ---------- Tiers and cards ----------

export async function saveTier(id: string | undefined, payload: ReturnType<typeof toTierPayload>) {
    return id ? send<{ cardsChanged: number }>("PATCH", `/privilege-tiers/${id}`, payload) : send<{ cardsChanged: number }>("POST", "/privilege-tiers", payload);
}
export async function deleteTier(id: string) {
    return send("DELETE", `/privilege-tiers/${id}`);
}
export async function giveCard(body: { residentId: string; tierId: string; validUntil: string | null }) {
    return send<{ code: string }>("POST", "/privilege-cards", body);
}
export async function endCard(id: string, reason: string) {
    return send("POST", `/privilege-cards/${id}/end`, { reason });
}
export async function renewCard(id: string, validUntil: string) {
    return send("POST", `/privilege-cards/${id}/renew`, { validUntil });
}
export async function newCardQr(id: string) {
    return send("POST", `/privilege-cards/${id}/new-qr`);
}
export async function refreshCards() {
    return send<{ changed: number }>("POST", "/privilege-cards/refresh");
}

// ---------- Partners and offers ----------

export async function savePartner(id: string | undefined, payload: ReturnType<typeof toPartnerPayload>) {
    return id ? send<{ id?: string }>("PATCH", `/privilege-partners/${id}`, payload) : send<{ id?: string }>("POST", "/privilege-partners", payload);
}
export async function deletePartner(id: string) {
    return send("DELETE", `/privilege-partners/${id}`);
}
export async function newPartnerLink(id: string) {
    const result = await send<{ token: string }>("POST", `/privilege-partners/${id}/link`);
    if (!result.ok) return result;
    const base = (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
    return { ok: true as const, data: { url: `${base}/redeem/${result.data.token}` } };
}
export async function uploadPartnerLogo(id: string, form: FormData) {
    return picture(`/privilege-partners/${id}/logo`, form);
}
export async function saveOffer(partnerId: string, id: string | undefined, payload: ReturnType<typeof toOfferPayload>) {
    return id ? send("PATCH", `/privilege-offers/${id}`, payload) : send("POST", `/privilege-partners/${partnerId}/offers`, payload);
}
export async function deleteOffer(id: string) {
    return send("DELETE", `/privilege-offers/${id}`);
}
export async function uploadOfferImage(id: string, form: FormData) {
    return picture(`/privilege-offers/${id}/image`, form);
}

// ---------- Classes ----------

export async function saveClass(id: string | undefined, payload: ClassPayload) {
    return id ? send<{ id?: string }>("PATCH", `/classes/${id}`, payload) : send<{ id?: string }>("POST", "/classes", payload);
}
export async function deleteClass(id: string) {
    return send("DELETE", `/classes/${id}`);
}
// Facility bookings in the same area at these times (a warning, nothing is saved)
export async function checkClashes(payload: ClassPayload) {
    return apiSend<Clash[]>("POST", "/classes/clashes", payload);
}
export async function cancelSession(id: string, reason: string) {
    return send<{ told: number }>("POST", `/classes/sessions/${id}/cancel`, { reason });
}
export async function readAttendees(sessionId: string): Promise<Attendees | undefined> {
    return apiGet<Attendees>(`/classes/sessions/${sessionId}/attendees`);
}
export async function bookForResident(sessionId: string, residentId: string) {
    return send<{ status: string }>("POST", `/classes/sessions/${sessionId}/bookings`, { residentId });
}
export async function cancelBookingForResident(id: string) {
    return send("POST", `/classes/bookings/${id}/cancel`);
}
export async function markAttendance(id: string, attended: boolean | null) {
    return send("POST", `/classes/bookings/${id}/attendance`, { attended });
}

// ---------- Residents ----------

export async function bookClass(sessionId: string) {
    return send<{ status: "BOOKED" | "WAITLISTED" }>("POST", `/my-privileges/classes/${sessionId}/book`);
}
export async function leaveClass(bookingId: string) {
    return send("POST", `/my-privileges/bookings/${bookingId}/cancel`);
}

// ---------- Partner page: no login, so no session token is sent ----------

async function partnerCall<T>(token: string, step: "" | "/check" | "/confirm", body: unknown = {}): Promise<ApiResult<T>> {
    const res = await fetch(`${API_URL}/redeem/${encodeURIComponent(token)}${step}`, { method: "POST", headers: { "content-type": "application/json", ...(await forwardedFor()) }, body: JSON.stringify(body), cache: "no-store" });
    const json = await res.json().catch(() => null);
    if (!res.ok) return { ok: false, error: Array.isArray(json?.message) ? json.message.join(" • ") : (json?.message ?? "Please try again") };
    return { ok: true, data: json as T };
}
export async function openRedeemPage(token: string) {
    return partnerCall<RedeemPage>(token, "");
}
export async function checkCard(token: string, card: string) {
    return partnerCall<RedeemCheck>(token, "/check", { card });
}
export async function redeemOffer(token: string, body: { card: string; offerId: string; requestKey: string }) {
    return partnerCall<{ offerTitle: string }>(token, "/confirm", body);
}
