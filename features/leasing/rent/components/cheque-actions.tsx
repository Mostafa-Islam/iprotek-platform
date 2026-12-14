"use client";
/**
 * File: features/leasing/rent/components/cheque-actions.tsx
 * Purpose: "⋯" menu of one cheque (register + lease tab, rent.edit): Deposit, Mark cleared (= payment + receipt), Bounced
 *          (reason, bank charge — recorded only), Replace, Return to tenant, Cancel. The items follow the flow
 *          (cheque-status.ts); each opens one step dialog. The API is the lock.
 */
import { useState } from "react";
import { Ban, Landmark, Repeat2, TriangleAlert, Undo2, CheckCircle2 } from "lucide-react";
import RowMenu from "@/components/ui/row-menu";
import { formatMoney } from "@/lib/format";
import { REASON_MIN } from "../../schema";
import { bounceCheque, cancelCheque, clearCheque, depositCheque, replaceCheque, returnCheque } from "../actions";
import { chequeActions } from "../cheque-status";
import type { Cheque } from "../types";
import StepDialog, { type Step } from "./step-dialog";

type ChequeActionsProps = { cheque: Cheque; today: string; bankCharge?: number; canEdit: boolean };

export default function ChequeActions({ cheque: c, today, bankCharge, canEdit }: ChequeActionsProps) {
    const [step, setStep] = useState<Step | null>(null);
    const show = chequeActions(c, canEdit);
    if (!Object.values(show).some(Boolean)) return null;
    const summary = `Cheque ${c.chequeNumber} · ${c.bankName} · ${formatMoney(c.amount)}`;

    const steps = {
        deposit: {
            title: "Deposit at the bank",
            summary,
            fields: [{ name: "on", label: "Deposited on", type: "date", required: true, max: today, value: today }],
            confirmLabel: "Mark deposited",
            run: (v) => depositCheque(c.id, v.on),
        },
        clear: {
            title: "Cheque cleared",
            summary,
            text: `Records the payment of installment ${c.installmentNumber} with a receipt. Anything above it pays the next oldest rent.`,
            fields: [{ name: "on", label: "Cleared on", type: "date", required: true, max: today, value: today }],
            confirmLabel: "Mark cleared",
            run: (v) => clearCheque(c.id, v.on),
        },
        bounce: {
            title: "Cheque bounced",
            summary,
            text: c.status === "CLEARED" ? "Its payment is reversed and the rent is due again." : "The rent stays due.",
            fields: [
                { name: "on", label: "Bounced on", type: "date", required: true, max: today, value: today },
                { name: "reason", label: "Bank's reason", type: "text", required: true, min: 3, hint: "e.g. insufficient funds" },
                { name: "charge", label: "Bank charge (QAR)", type: "money", value: bankCharge === undefined ? "" : String(bankCharge), hint: "Recorded only — empty = the amount in Settings → Leasing" },
            ],
            confirmLabel: "Mark bounced",
            danger: true,
            run: (v) => bounceCheque(c.id, { bouncedOn: v.on, reason: v.reason, bankCharge: v.charge ? Number(v.charge) : null }),
        },
        replace: {
            title: "Replace the cheque",
            summary,
            text: `The new cheque pays installment ${c.installmentNumber}.`,
            fields: [
                { name: "receivedOn", label: "Received on", type: "date", required: true, max: today, value: today },
                { name: "number", label: "New cheque no.", type: "text", required: true },
                { name: "bank", label: "Bank", type: "text", required: true, min: 2, value: c.bankName },
                { name: "drawer", label: "Name on the account", type: "text", required: true, min: 2, value: c.drawerName },
                { name: "amount", label: "Amount (QAR)", type: "money", required: true, value: c.amount.toFixed(2) },
                { name: "date", label: "Cheque date", type: "date", required: true, value: today },
            ],
            confirmLabel: "Replace",
            run: (v) => replaceCheque(c.id, { receivedOn: v.receivedOn, chequeNumber: v.number, bankName: v.bank, drawerName: v.drawer, amount: Number(v.amount), chequeDate: v.date }),
        },
        return: {
            title: "Return to the tenant",
            summary,
            text: c.returnReason,
            fields: [
                { name: "on", label: "Returned on", type: "date", required: true, max: today, value: today },
                { name: "note", label: "Note", type: "textarea", hint: "e.g. who collected it" },
            ],
            confirmLabel: "Mark returned",
            run: (v) => returnCheque(c.id, { returnedOn: v.on, note: v.note || null }),
        },
        cancel: {
            title: "Cancel cheque",
            summary,
            text: "For a cheque recorded by mistake.",
            fields: [{ name: "reason", label: "Reason", type: "textarea", required: true, min: REASON_MIN }],
            confirmLabel: "Cancel cheque",
            danger: true,
            run: (v) => cancelCheque(c.id, v.reason),
        },
    } satisfies Record<string, Step>;

    return (
        <>
            <RowMenu
                items={[
                    { label: "Deposit at the bank", icon: Landmark, hidden: !show.deposit, onSelect: () => setStep(steps.deposit) },
                    { label: "Mark cleared", icon: CheckCircle2, hidden: !show.clear, onSelect: () => setStep(steps.clear) },
                    { label: "Bounced", icon: TriangleAlert, hidden: !show.bounce, danger: true, onSelect: () => setStep(steps.bounce) },
                    { label: "Replace", icon: Repeat2, hidden: !show.replace, onSelect: () => setStep(steps.replace) },
                    { label: "Return to tenant", icon: Undo2, hidden: !show.return, onSelect: () => setStep(steps.return) },
                    { label: "Cancel", icon: Ban, hidden: !show.cancel, danger: true, onSelect: () => setStep(steps.cancel) },
                ]}
            />
            <StepDialog step={step} onClose={() => setStep(null)} />
        </>
    );
}
