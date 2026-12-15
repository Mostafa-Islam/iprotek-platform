"use client";
/**
 * File: features/leasing/owner-billing/components/owner-payments.tsx
 * Purpose: Payments of one owner invoice (Step 40): money received with its receipt, the deduction made by a remittance, and the
 *          reversal rows of voided ones. "Void" (owner-billing.approve, reason) — a deduction is undone on the statement.
 */
import { useState } from "react";
import Link from "next/link";
import { Ban } from "lucide-react";
import Badge from "@/components/ui/badge";
import FormattedDate from "@/components/ui/formatted-date";
import RowMenu from "@/components/ui/row-menu";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import StepDialog, { type Step } from "../../rent/components/step-dialog";
import { REASON_MIN } from "../../schema";
import { voidOwnerPayment } from "../actions";
import { OWNER_METHOD_LABEL } from "../tones";
import type { OwnerPayment } from "../types";

export default function OwnerPayments({ payments, canVoid }: { payments: OwnerPayment[]; canVoid: boolean }) {
    const [step, setStep] = useState<Step | null>(null);
    if (!payments.length) return <p className="text-small text-ink-3">Nothing paid yet.</p>;

    const voidStep = (p: OwnerPayment): Step => ({
        title: "Void payment",
        summary: `${p.receipt?.code ?? "Payment"} · ${formatMoney(p.amount)} · ${OWNER_METHOD_LABEL[p.method]}`,
        text: "The invoice is to pay again. The receipt stays, marked void.",
        fields: [{ name: "reason", label: "Reason", type: "textarea", required: true, min: REASON_MIN }],
        confirmLabel: "Void payment",
        danger: true,
        run: (v) => voidOwnerPayment(p.id, v.reason),
    });

    return (
        <>
            <ul className="divide-y divide-border">
                {payments.map((p) => (
                    <li key={p.id} className={cn("flex items-start justify-between gap-3 py-2.5 text-small first:pt-0", (p.voided || p.reversal) && "text-ink-3")}>
                        <div>
                            <p className={cn("font-semibold", p.voided ? "line-through" : !p.reversal && "text-ink")}>{formatMoney(p.amount)}</p>
                            <p className="text-caption text-ink-3">
                                <FormattedDate value={p.paidOn} /> · {OWNER_METHOD_LABEL[p.method]}
                                {p.reference && ` · ${p.reference}`}
                            </p>
                            {p.reversal ? (
                                <p className="text-caption">
                                    <Badge tone="danger">Void</Badge> {p.note}
                                </p>
                            ) : (
                                p.note && <p className="text-caption text-ink-3">{p.note}</p>
                            )}
                        </div>
                        <div className="flex items-center gap-2">
                            {p.receipt && (
                                <Link href={`/owner-invoices/receipts/${p.receipt.id}`} className="font-mono font-semibold text-primary-600 hover:underline">
                                    {p.receipt.code}
                                </Link>
                            )}
                            {canVoid && !p.voided && !p.reversal && p.method !== "DEDUCTION" && <RowMenu items={[{ label: "Void", icon: Ban, danger: true, onSelect: () => setStep(voidStep(p)) }]} />}
                        </div>
                    </li>
                ))}
            </ul>
            <StepDialog step={step} onClose={() => setStep(null)} />
        </>
    );
}
