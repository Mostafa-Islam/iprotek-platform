"use server";
/**
 * File: features/leasing/owner-billing/actions.ts
 * Purpose: Server Actions of owner invoicing and commissions (Step 40): generate / edit / recalculate / issue / cancel / void an
 *          invoice, owner payments, the remittance to the owner, commission steps, and the agent of a lease. The API checks
 *          every rule under a lock; its message is shown as it is.
 */
import { revalidatePath } from "next/cache";
import { type ApiResult, apiSend } from "@/lib/api";
import type { CommissionBasis, CommissionPayer, GenerateResult } from "./types";

// Pages that show owner billing
function refresh() {
    for (const path of ["/owner-invoices", "/owner-statements", "/commissions", "/contracts", "/leasing"]) revalidatePath(path, "layout");
    revalidatePath("/dashboard");
}

async function send<T = unknown>(method: "POST" | "PATCH", path: string, body: unknown): Promise<ApiResult<T>> {
    const result = await apiSend<T>(method, path, body);
    if (result.ok) refresh();
    return result;
}

// ---------- Invoices ----------

// A draft for every agreement whose period ends in that month ("YYYY-MM"); existing ones are skipped
export async function generateInvoices(month: string) {
    return send<GenerateResult>("POST", "/owner-invoices/generate", { month });
}

export async function updateInvoice(id: string, body: { extraWorks: { description: string; amount: number; reference: string | null }[]; notes: string | null }) {
    return send("PATCH", `/owner-invoices/${id}`, body);
}

export async function recalculateInvoice(id: string) {
    return send("POST", `/owner-invoices/${id}/recalculate`, {});
}

export async function issueInvoice(id: string) {
    return send("POST", `/owner-invoices/${id}/issue`, {});
}

export async function cancelInvoice(id: string, reason: string) {
    return send("POST", `/owner-invoices/${id}/cancel`, { reason });
}

export async function voidInvoice(id: string, reason: string) {
    return send("POST", `/owner-invoices/${id}/void`, { reason });
}

export async function recordOwnerPayment(id: string, body: { paidOn: string; amount: number; method: string; reference: string | null; notes: string | null }) {
    return send<{ receiptId: string; receiptCode: string }>("POST", `/owner-invoices/${id}/payments`, body);
}

export async function voidOwnerPayment(paymentId: string, reason: string) {
    return send("POST", `/owner-invoices/payments/${paymentId}/void`, { reason });
}

// ---------- Remittance ----------

export async function recordRemittance(invoiceId: string, body: { paidOn: string; deductInvoice: boolean; method: string | null; reference: string | null; notes: string | null }) {
    return send<{ amount: number; deducted: number }>("POST", `/owner-statements/${invoiceId}/remittance`, body);
}

export async function voidRemittance(id: string, reason: string) {
    return send("POST", `/owner-statements/remittances/${id}/void`, { reason });
}

// ---------- Monthly reports (Step 41) ----------

// Makes the PDF, keeps it and emails it to the owner (once per agreement and month)
export async function sendMonthlyReport(agreementId: string, month: string) {
    return send("POST", `/owner-monthly-reports/${agreementId}/${month}/send`, {});
}

// The same PDF again, to the owner's current address
export async function resendMonthlyReport(agreementId: string, month: string) {
    return send("POST", `/owner-monthly-reports/${agreementId}/${month}/resend`, {});
}

// ---------- Commissions ----------

export async function approveCommission(id: string) {
    return send("POST", `/commissions/${id}/approve`, {});
}

export async function payCommission(id: string, body: { paidOn: string; method: string; reference: string | null }) {
    return send("POST", `/commissions/${id}/pay`, body);
}

export async function cancelCommission(id: string, reason: string) {
    return send("POST", `/commissions/${id}/cancel`, { reason });
}

// The agent and commission terms of a lease (DRAFT / SIGNED); no agent → no commission
export async function setLeaseAgent(contractId: string, body: { agentPartyId: string | null; commissionBasis?: CommissionBasis; commissionValue?: number; commissionPayer?: CommissionPayer }) {
    return send("PATCH", `/contracts/${contractId}`, body);
}
