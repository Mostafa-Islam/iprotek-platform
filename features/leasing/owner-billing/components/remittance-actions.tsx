"use client";
/**
 * File: features/leasing/owner-billing/components/remittance-actions.tsx
 * Purpose: "Pay the owner" on a statement (Step 40, owner-billing.create): records the rent paid over — with the invoice settled
 *          from it, or in full when the owner pays the invoice apart — and "Void payment" (owner-billing.approve), which also
 *          undoes the deduction. The amounts come from the API.
 */
import { useState } from "react";
import { Ban, HandCoins } from "lucide-react";
import { formatMoney } from "@/lib/format";
import StepDialog, { SMALL_BUTTON, SMALL_MAIN_BUTTON, type Step } from "../../rent/components/step-dialog";
import { REASON_MIN } from "../../schema";
import { recordRemittance, voidRemittance } from "../actions";
import { OWNER_METHOD_OPTIONS } from "../tones";
import type { OwnerBillingCan, OwnerStatementDetail } from "../types";

export default function RemittanceActions({ statement: s, today, can }: { statement: OwnerStatementDetail; today: string; can: OwnerBillingCan }) {
    const [step, setStep] = useState<Step | null>(null);
    const summary = `${s.ownerName} · ${s.buildingName} · ${s.code}`;
    const { remitDeducted: net, remitFull: full, remittance } = s;

    // One way only when nothing is left to deduct (the owner already paid the invoice)
    const choice = net.deducted > 0;
    const pay: Step = {
        title: "Pay the owner",
        summary,
        text: choice ? undefined : `${formatMoney(full.amount)} of collected rent goes to the owner.`,
        fields: [
            { name: "on", label: "Paid on", type: "date", required: true, max: today, value: today },
            ...(choice
                ? [
                      {
                          name: "how",
                          label: "The invoice",
                          type: "select" as const,
                          required: true,
                          value: "deduct",
                          options: [
                              { value: "deduct", label: `Settle it from the rent — pay ${formatMoney(net.amount)}` },
                              { value: "apart", label: `The owner pays it apart — pay ${formatMoney(full.amount)}` },
                          ],
                      },
                  ]
                : []),
            { name: "method", label: "Method", type: "select", required: net.amount > 0, options: OWNER_METHOD_OPTIONS, hint: net.amount > 0 ? undefined : "Not needed when the rent only covers the invoice" },
            { name: "reference", label: "Reference", type: "text", hint: "Transfer or cheque number" },
            { name: "notes", label: "Notes", type: "textarea" },
        ],
        confirmLabel: "Record payment",
        run: (v) => recordRemittance(s.id, { paidOn: v.on, deductInvoice: choice ? v.how === "deduct" : true, method: v.method || null, reference: v.reference || null, notes: v.notes || null }),
    };

    return (
        <>
            {can.create && s.canRemit && (
                <button type="button" onClick={() => setStep(pay)} className={SMALL_MAIN_BUTTON}>
                    <HandCoins className="size-4" /> Pay the owner
                </button>
            )}
            {can.approve && remittance && (
                <button
                    type="button"
                    onClick={() =>
                        setStep({
                            title: "Void the payment to the owner",
                            summary: `${summary} · ${formatMoney(remittance.amount)}`,
                            text: remittance.deducted > 0 ? `The ${formatMoney(remittance.deducted)} deducted for the invoice is to pay again.` : undefined,
                            fields: [{ name: "reason", label: "Reason", type: "textarea", required: true, min: REASON_MIN }],
                            confirmLabel: "Void payment",
                            danger: true,
                            run: (v) => voidRemittance(remittance.id, v.reason),
                        })
                    }
                    className={SMALL_BUTTON}
                >
                    <Ban className="size-4" /> Void payment
                </button>
            )}
            <StepDialog step={step} onClose={() => setStep(null)} />
        </>
    );
}
