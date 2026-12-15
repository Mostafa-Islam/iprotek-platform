/**
 * File: features/leasing/owner-billing/invoice-status.ts
 * Purpose: The flow of an owner invoice (Step 40) — ⚠ COPY of the API's src/leasing/owner-billing/owner-invoice-status.ts
 *          (change both). Used only to show the buttons the API will accept. Pure (no "@/" imports) so status.test.mts can run it.
 */

export const INVOICE_STATUSES = ["DRAFT", "ISSUED", "PART_PAID", "PAID", "CANCELLED", "VOID"] as const;
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

// PART_PAID / PAID come from the payments, never from a button
export const INVOICE_TRANSITIONS: Record<InvoiceStatus, readonly InvoiceStatus[]> = {
    DRAFT: ["ISSUED", "CANCELLED"],
    ISSUED: ["PART_PAID", "PAID", "VOID"],
    PART_PAID: ["ISSUED", "PAID"],
    PAID: ["ISSUED", "PART_PAID"],
    CANCELLED: [],
    VOID: [],
};

export const canMoveInvoice = (from: InvoiceStatus, to: InvoiceStatus) => INVOICE_TRANSITIONS[from].includes(to);

// Invoice buttons for this user now: the flow + owner-billing permissions + the amounts
export function invoiceActions(i: { status: InvoiceStatus; paid: number; balance: number; remitted: boolean }, can: { create: boolean; edit: boolean; approve: boolean }) {
    const draft = i.status === "DRAFT";
    const issued = i.status === "ISSUED" || i.status === "PART_PAID" || i.status === "PAID";
    return {
        edit: draft && can.edit, // extra works, notes, recalculate
        issue: draft && can.approve,
        cancel: canMoveInvoice(i.status, "CANCELLED") && can.edit,
        pay: issued && i.balance > 0 && can.create,
        void: issued && i.paid === 0 && !i.remitted && can.approve, // a zero invoice is "paid" without a payment
    };
}
