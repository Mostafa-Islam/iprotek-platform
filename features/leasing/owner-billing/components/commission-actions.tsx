"use client";
/**
 * File: features/leasing/owner-billing/components/commission-actions.tsx
 * Purpose: "⋯" menu of one agent's commission (Step 40; list + contract card): Approve (four-eyes — the API refuses who
 *          activated the lease), Paid to the agent, Cancel (not while it is on an owner invoice). Flow: commission-status.ts.
 */
import { useState } from "react";
import { Ban, CheckCircle2, HandCoins } from "lucide-react";
import RowMenu from "@/components/ui/row-menu";
import { formatMoney } from "@/lib/format";
import StepDialog, { type Step } from "../../rent/components/step-dialog";
import { REASON_MIN } from "../../schema";
import { approveCommission, cancelCommission, payCommission } from "../actions";
import { commissionActions } from "../commission-status";
import { OWNER_METHOD_OPTIONS } from "../tones";
import type { Commission, OwnerBillingCan } from "../types";

export default function CommissionActions({ commission: c, today, can }: { commission: Commission; today: string; can: OwnerBillingCan }) {
    const [step, setStep] = useState<Step | null>(null);
    const show = commissionActions({ status: c.status, billed: !!c.invoice }, can);
    if (!Object.values(show).some(Boolean)) return null;
    const summary = `${c.code} · ${c.agent.name} · ${formatMoney(c.amount)}`;

    const steps = {
        approve: {
            title: "Approve the commission",
            summary,
            text: c.payer === "OWNER" ? "It also goes on the owner's next invoice." : undefined,
            fields: [],
            confirmLabel: "Approve",
            run: () => approveCommission(c.id),
        },
        pay: {
            title: "Paid to the agent",
            summary,
            fields: [
                { name: "on", label: "Paid on", type: "date", required: true, max: today, value: today },
                { name: "method", label: "Method", type: "select", required: true, options: OWNER_METHOD_OPTIONS },
                { name: "reference", label: "Reference", type: "text", hint: "Transfer or cheque number" },
            ],
            confirmLabel: "Mark paid",
            run: (v) => payCommission(c.id, { paidOn: v.on, method: v.method, reference: v.reference || null }),
        },
        cancel: {
            title: "Cancel the commission",
            summary,
            fields: [{ name: "reason", label: "Reason", type: "textarea", required: true, min: REASON_MIN }],
            confirmLabel: "Cancel commission",
            danger: true,
            run: (v) => cancelCommission(c.id, v.reason),
        },
    } satisfies Record<string, Step>;

    return (
        <>
            <RowMenu
                items={[
                    { label: "Approve", icon: CheckCircle2, hidden: !show.approve, onSelect: () => setStep(steps.approve) },
                    { label: "Paid to the agent", icon: HandCoins, hidden: !show.pay, onSelect: () => setStep(steps.pay) },
                    { label: "Cancel", icon: Ban, hidden: !show.cancel, danger: true, onSelect: () => setStep(steps.cancel) },
                ]}
            />
            <StepDialog step={step} onClose={() => setStep(null)} />
        </>
    );
}
