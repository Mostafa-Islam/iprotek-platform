"use server";
/**
 * File: features/leasing/actions.ts
 * Purpose: Server Actions of the Leasing & Contracts module (Step 38b): enquiries (create, edit, status, viewings, delete),
 *          offers (draft, edit, submit, approve, reject, accept, withdraw, mark expired, delete), unit leasing data,
 *          parties, contracts (create, edit, sign, activate, notice, terminate, close as expired, renew, cancel, delete) and
 *          contract documents. The API checks every rule (scope, flow, four-eyes, overlaps under a lock → 409) and its message is
 *          shown as it is.
 */
import { revalidatePath } from "next/cache";
import { type ApiResult, apiSend, apiSendForm } from "@/lib/api";
import type { ContractPayload, ContractUpdatePayload, EnquiryPayload, LeasableUnitPayload, OfferPayload, PartyPayload, ViewingPayload } from "./payload";

// Pages that show leasing data
function refresh() {
    revalidatePath("/leasing", "layout");
    revalidatePath("/contracts", "layout");
    revalidatePath("/dashboard");
}

// Run one API call, reload on success
async function send<T = unknown>(method: "POST" | "PUT" | "PATCH" | "DELETE", path: string, body?: unknown): Promise<ApiResult<T>> {
    const result = await apiSend<T>(method, path, body);
    if (result.ok) refresh();
    return result;
}

// ---------- Enquiries ----------

export async function createEnquiry(payload: EnquiryPayload) {
    return send<{ id: string; code: string }>("POST", "/lease-enquiries", payload);
}

export async function updateEnquiry(id: string, payload: EnquiryPayload) {
    return send("PATCH", `/lease-enquiries/${id}`, payload);
}

// VIEWING by hand, or LOST with a reason (OFFERED / WON follow the offers and contracts)
export async function setEnquiryStatus(id: string, status: "VIEWING" | "LOST", reason?: string) {
    return send("POST", `/lease-enquiries/${id}/status`, { status, reason: reason || null });
}

export async function deleteEnquiry(id: string) {
    return send("DELETE", `/lease-enquiries/${id}`);
}

export async function addViewing(enquiryId: string, payload: ViewingPayload) {
    return send("POST", `/lease-enquiries/${enquiryId}/viewings`, payload);
}

export async function updateViewing(enquiryId: string, viewingId: string, payload: ViewingPayload) {
    return send("PATCH", `/lease-enquiries/${enquiryId}/viewings/${viewingId}`, payload);
}

// ---------- Offers ----------

export async function createOffer(payload: OfferPayload) {
    return send<{ id: string; code: string }>("POST", "/lease-offers", payload);
}

export async function updateOffer(id: string, payload: OfferPayload) {
    return send("PATCH", `/lease-offers/${id}`, payload);
}

// → waiting for approval, or approved at once when the Leasing settings need no approval
export async function submitOffer(id: string) {
    return send<{ ok: true; status: string }>("POST", `/lease-offers/${id}/submit`);
}

export async function approveOffer(id: string, note?: string) {
    return send("POST", `/lease-offers/${id}/approve`, { note: note || null });
}

export async function rejectOffer(id: string, reason: string) {
    return send("POST", `/lease-offers/${id}/reject`, { reason });
}

export async function acceptOffer(id: string) {
    return send("POST", `/lease-offers/${id}/accept`);
}

export async function withdrawOffer(id: string, reason: string) {
    return send("POST", `/lease-offers/${id}/withdraw`, { reason });
}

export async function expireOffer(id: string) {
    return send("POST", `/lease-offers/${id}/expire`);
}

export async function deleteOffer(id: string) {
    return send("DELETE", `/lease-offers/${id}`);
}

// ---------- Units ----------

export async function saveLeasableUnit(unitId: string, payload: LeasableUnitPayload) {
    return send("PUT", `/leasing/units/${unitId}`, payload);
}

// ---------- Parties ----------

export async function createParty(payload: PartyPayload) {
    return send<{ id: string; code: string }>("POST", "/lease-parties", payload);
}

export async function updateParty(id: string, payload: PartyPayload) {
    return send("PATCH", `/lease-parties/${id}`, payload);
}

// Only when unused (409 → deactivate instead)
export async function deleteParty(id: string) {
    return send("DELETE", `/lease-parties/${id}`);
}

// ---------- Contracts (Step 38b-2) ----------

export async function createContract(payload: ContractPayload) {
    return send<{ id: string; code: string }>("POST", "/contracts", payload);
}

// DRAFT: the terms · SIGNED / ACTIVE: registration, renewal terms, notes (the API refuses the rest)
export async function updateContract(id: string, payload: ContractUpdatePayload) {
    return send("PATCH", `/contracts/${id}`, payload);
}

export async function signContract(id: string, body: { signedOn: string; registrationNumber: string | null; registrationDate: string | null }) {
    return send("POST", `/contracts/${id}/sign`, body);
}

// warnings: e.g. no registration number yet; residentId: the Master Tenant (new or existing)
export async function activateContract(id: string, moveInDate: string) {
    return send<{ ok: true; residentId: string | null; warnings: string[] }>("POST", `/contracts/${id}/activate`, { moveInDate });
}

export async function giveNotice(id: string, body: { noticeGivenOn: string; plannedEndDate: string; reason: string }) {
    return send("POST", `/contracts/${id}/notice`, body);
}

// movedOut false = only the contract closed (the tenant no longer lives in the unit) — the dialog shows the message
export async function terminateContract(id: string, body: { endedOn: string; reason: string }) {
    return send<{ ok: true; movedOut: boolean; message: string }>("POST", `/contracts/${id}/terminate`, body);
}

export async function expireContract(id: string, body: { endedOn: string; note: string | null }) {
    return send<{ ok: true; movedOut: boolean; message: string }>("POST", `/contracts/${id}/expire`, body);
}

// A linked DRAFT starting the day after the end
export async function renewContract(id: string, body: { termMonths?: number; monthlyRent?: number | null; feeValue?: number | null }) {
    return send<{ id: string; code: string }>("POST", `/contracts/${id}/renew`, body);
}

export async function cancelContract(id: string, reason: string) {
    return send("POST", `/contracts/${id}/cancel`, { reason });
}

export async function deleteContract(id: string) {
    return send("DELETE", `/contracts/${id}`);
}

// ---------- Contract documents (personal data: contract-documents.*) ----------

// ONE file (multipart "file" + kind + title); the API checks the bytes, 10 MB, 20 per contract
export async function uploadContractDocument(contractId: string, form: FormData): Promise<ApiResult<unknown>> {
    const file = form.get("file");
    const body = new FormData();
    if (file instanceof File && file.size > 0) body.append("file", file, file.name);
    body.append("kind", String(form.get("kind") ?? "OTHER"));
    const title = String(form.get("title") ?? "").trim();
    if (title) body.append("title", title);
    const result = await apiSendForm(`/contracts/${contractId}/documents`, body, "The file is too large — at most 10 MB");
    if (result.ok) refresh();
    return result;
}

export async function deleteContractDocument(contractId: string, docId: string) {
    return send("DELETE", `/contracts/${contractId}/documents/${docId}`);
}
