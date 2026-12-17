"use server";
/**
 * File: features/leasing/rent/actions.ts
 * Purpose: Server Actions of the rent parts (Step 39): schedule, payments, tenant credit, void, waive; cheques (receive
 *          several, deposit, clear, bounce, replace, return, cancel); deposits (receive, void, refund / forfeit a booking
 *          deposit, settlement). The API checks every rule under a lock; its message is shown as it is.
 */
import { revalidatePath } from "next/cache";
import { type ApiResult, apiSend } from "@/lib/api";
import type { DeductionKind } from "./types";

// Pages that show money
function refresh() {
    for (const path of ["/rent", "/cheques", "/deposits", "/contracts", "/leasing"]) revalidatePath(path, "layout");
    revalidatePath("/dashboard");
}

async function post<T = unknown>(path: string, body: unknown): Promise<ApiResult<T>> {
    const result = await apiSend<T>("POST", path, body);
    if (result.ok) refresh();
    return result;
}

type ReceiptResult = { receiptId: string; receiptCode: string };
type Split = { installmentId: string; amount: number }[];

// ---------- Schedule + payments ----------

export async function generateSchedule(contractId: string, settledUpTo: string | null) {
    return post<{ count: number; settled: number }>(`/rent/contracts/${contractId}/schedule`, { settledUpTo });
}

// allocations null = oldest installment first
export async function recordPayment(contractId: string, body: { receivedOn: string; amount: number; method: string; reference: string | null; notes: string | null; allocations: Split | null }) {
    return post<ReceiptResult>(`/rent/contracts/${contractId}/payments`, body);
}

export async function applyCredit(paymentId: string) {
    return post(`/rent/payments/${paymentId}/apply`, {});
}

export async function voidPayment(paymentId: string, reason: string) {
    return post(`/rent/payments/${paymentId}/void`, { reason });
}

export async function waiveInstallment(installmentId: string, reason: string) {
    return post(`/rent/installments/${installmentId}/waive`, { reason });
}

// ---------- Cheques ----------

export async function receiveCheques(
    contractId: string,
    body: { receivedOn: string; bankName: string; drawerName: string; notes: string | null; cheques: { chequeNumber: string; amount: number; chequeDate: string; installmentNumber: number }[] },
) {
    return post<{ count: number }>(`/rent-cheques/contracts/${contractId}`, body);
}

export async function depositCheque(id: string, depositedOn: string) {
    return post(`/rent-cheques/${id}/deposit`, { depositedOn });
}

// → a payment with its receipt; credit = more than the open installments needed
export async function clearCheque(id: string, clearedOn: string) {
    return post<ReceiptResult & { credit: number }>(`/rent-cheques/${id}/clear`, { clearedOn });
}

export async function bounceCheque(id: string, body: { bouncedOn: string; reason: string; bankCharge: number | null }) {
    return post(`/rent-cheques/${id}/bounce`, body);
}

export async function replaceCheque(id: string, body: { receivedOn: string; chequeNumber: string; bankName: string; drawerName: string; amount: number; chequeDate: string }) {
    return post(`/rent-cheques/${id}/replace`, body);
}

export async function returnCheque(id: string, body: { returnedOn: string; note: string | null }) {
    return post(`/rent-cheques/${id}/return`, body);
}

export async function cancelCheque(id: string, reason: string) {
    return post(`/rent-cheques/${id}/cancel`, { reason });
}

// ---------- Deposits ----------

type DepositBody = { receivedOn: string; amount: number; method: string; reference: string | null };

export async function receiveDeposit(target: { contractId: string } | { offerId: string }, body: DepositBody) {
    return post<ReceiptResult>("contractId" in target ? `/lease-deposits/contracts/${target.contractId}` : `/lease-deposits/offers/${target.offerId}`, body);
}

export async function voidDepositReceipt(depositId: string, entryId: string, reason: string) {
    return post(`/lease-deposits/${depositId}/entries/${entryId}/void`, { reason });
}

export async function refundBookingDeposit(depositId: string, body: { refundedOn: string; method: string; reference: string | null; reason: string }) {
    return post(`/lease-deposits/${depositId}/refund`, body);
}

export async function forfeitBookingDeposit(depositId: string, reason: string) {
    return post(`/lease-deposits/${depositId}/forfeit`, { reason });
}

export async function requestSettlement(depositId: string, body: { deductions: { kind: DeductionKind; amount: number; reason: string; workOrderCode: string | null; claimId: string | null }[]; notes: string | null }) {
    return post(`/lease-deposits/${depositId}/settlement`, body);
}

// A deduction proposed by a move-out form that the office doesn't want to use (Step 43)
export async function dismissClaim(id: string, reason: string) {
    return post(`/lease-deposits/claims/${id}/dismiss`, { reason });
}

export async function approveSettlement(id: string, note: string) {
    return post(`/lease-deposits/settlements/${id}/approve`, { note: note || null });
}

export async function rejectSettlement(id: string, reason: string) {
    return post(`/lease-deposits/settlements/${id}/reject`, { reason });
}

export async function payOutSettlement(id: string, body: { refundedOn: string; method: string | null; reference: string | null }) {
    return post(`/lease-deposits/settlements/${id}/pay-out`, body);
}
