"use client";
/**
 * File: features/leasing/owner-billing/components/invoice-actions.tsx
 * Purpose: Buttons of one owner invoice (Step 40), by the flow and the permissions (invoice-status.ts): a draft — Extra works
 *          and notes, Recalculate, Issue, Cancel; an issued one — Record payment (a receipt), Void. The API is the lock.
 */
import { useState } from "react";
import { Ban, Banknote, CheckCircle2, Pencil, RefreshCw } from "lucide-react";
import Modal from "@/components/ui/modal";
import { formatMoney } from "@/lib/format";
import { REASON_MIN } from "../../schema";
import StepDialog, { SMALL_BUTTON, SMALL_MAIN_BUTTON, type Step } from "../../rent/components/step-dialog";
import { cancelInvoice, issueInvoice, recalculateInvoice, recordOwnerPayment, voidInvoice } from "../actions";
import { invoiceActions } from "../invoice-status";
import { OWNER_METHOD_OPTIONS } from "../tones";
import type { OwnerBillingCan, OwnerInvoiceDetail } from "../types";
import DraftInvoiceForm from "./draft-invoice-form";

export default function InvoiceActions({ invoice: i, today, can }: { invoice: OwnerInvoiceDetail; today: string; can: OwnerBillingCan }) {
    const [step, setStep] = useState<Step | null>(null);
    const [editing, setEditing] = useState(false);
    const show = invoiceActions({ status: i.status, paid: i.paid, balance: i.balance, remitted: !!i.remittance }, can);
    if (!Object.values(show).some(Boolean)) return null;
    const summary = `${i.code} · ${i.ownerName} · ${formatMoney(i.total)}`;

    const steps = {
        recalculate: {
            title: "Recalculate the draft",
            summary,
            text: "Reads the rent collected and the owner's commissions again. Your extra works and notes stay.",
            fields: [],
            confirmLabel: "Recalculate",
            run: () => recalculateInvoice(i.id),
        },
        issue: {
            title: "Issue the invoice",
            summary,
            text: "Its lines are frozen from now on. Rent that changes later is corrected on the owner's next invoice.",
            fields: [],
            confirmLabel: "Issue",
            run: () => issueInvoice(i.id),
        },
        pay: {
            title: "Record a payment",
            summary,
            text: `Received from the owner — ${formatMoney(i.balance)} is still to pay. To settle it from the collected rent instead, use “Pay the owner” on the statement.`,
            fields: [
                { name: "on", label: "Received on", type: "date", required: true, max: today, value: today },
                { name: "amount", label: "Amount (QAR)", type: "money", required: true, value: i.balance.toFixed(2) },
                { name: "method", label: "Method", type: "select", required: true, options: OWNER_METHOD_OPTIONS },
                { name: "reference", label: "Reference", type: "text", hint: "Transfer or cheque number" },
                { name: "notes", label: "Notes", type: "textarea" },
            ],
            confirmLabel: "Record payment",
            run: (v) => recordOwnerPayment(i.id, { paidOn: v.on, amount: Number(v.amount), method: v.method, reference: v.reference || null, notes: v.notes || null }),
        },
        cancel: {
            title: "Cancel the draft",
            summary,
            text: "The period can be invoiced again.",
            fields: [{ name: "reason", label: "Reason", type: "textarea", required: true, min: REASON_MIN }],
            confirmLabel: "Cancel draft",
            danger: true,
            run: (v) => cancelInvoice(i.id, v.reason),
        },
        void: {
            title: "Void the invoice",
            summary,
            text: "It prints with a VOID stamp. The period can be invoiced again and its commissions go on the next invoice.",
            fields: [{ name: "reason", label: "Reason", type: "textarea", required: true, min: REASON_MIN }],
            confirmLabel: "Void invoice",
            danger: true,
            run: (v) => voidInvoice(i.id, v.reason),
        },
    } satisfies Record<string, Step>;

    return (
        <>
            {show.edit && (
                <>
                    <button type="button" onClick={() => setEditing(true)} className={SMALL_BUTTON}>
                        <Pencil className="size-4" /> Extra works
                    </button>
                    <button type="button" onClick={() => setStep(steps.recalculate)} className={SMALL_BUTTON}>
                        <RefreshCw className="size-4" /> Recalculate
                    </button>
                </>
            )}
            {show.cancel && (
                <button type="button" onClick={() => setStep(steps.cancel)} className={SMALL_BUTTON}>
                    <Ban className="size-4" /> Cancel
                </button>
            )}
            {show.void && (
                <button type="button" onClick={() => setStep(steps.void)} className={SMALL_BUTTON}>
                    <Ban className="size-4" /> Void
                </button>
            )}
            {show.pay && (
                <button type="button" onClick={() => setStep(steps.pay)} className={SMALL_MAIN_BUTTON}>
                    <Banknote className="size-4" /> Record payment
                </button>
            )}
            {show.issue && (
                <button type="button" onClick={() => setStep(steps.issue)} className={SMALL_MAIN_BUTTON}>
                    <CheckCircle2 className="size-4" /> Issue
                </button>
            )}

            <StepDialog step={step} onClose={() => setStep(null)} />
            <Modal open={editing} onClose={() => setEditing(false)} className="max-w-2xl" icon={Pencil} title="Extra works and notes" description={summary}>
                {editing && <DraftInvoiceForm invoice={i} onClose={() => setEditing(false)} />}
            </Modal>
        </>
    );
}
