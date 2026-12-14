"use client";
/**
 * File: features/leasing/rent/components/payments-panel.tsx
 * Purpose: "Payments" tab of a lease (Step 39, rent.view): every payment with its receipt (print page), what it paid, the
 *          unused tenant credit + "Use the credit" (rent.edit) and "Void" (rent.approve, reason — a cheque's payment is
 *          reversed by marking the cheque bounced, rent from the deposit belongs to its settlement).
 */
import { useState } from "react";
import Link from "next/link";
import { Ban, Coins, Receipt } from "lucide-react";
import Badge from "@/components/ui/badge";
import EmptyState from "@/components/ui/empty-state";
import FormattedDate from "@/components/ui/formatted-date";
import RowMenu from "@/components/ui/row-menu";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { REASON_MIN } from "../../schema";
import { applyCredit, voidPayment } from "../actions";
import { METHOD_LABEL } from "../tones";
import type { LeaseMoney, Payment, RentCan } from "../types";
import StepDialog, { type Step } from "./step-dialog";

export default function PaymentsPanel({ money, can }: { money: LeaseMoney; can: RentCan }) {
    const [step, setStep] = useState<Step | null>(null);
    if (!money.payments.length) return <EmptyState icon={Receipt} title="No payments yet" description="Record one on the Schedule tab, or mark a cheque as cleared." />;

    const openRent = money.installments.some((i) => i.balance > 0);
    const summary = (p: Payment) => `${p.receipt?.code ?? "Payment"} · ${formatMoney(p.amount)} · ${METHOD_LABEL[p.method]}`;
    const voidStep = (p: Payment): Step => ({
        title: "Void payment",
        summary: summary(p),
        text: "The installments it paid are due again. The receipt stays, marked void.",
        fields: [{ name: "reason", label: "Reason", type: "textarea", required: true, min: REASON_MIN }],
        confirmLabel: "Void payment",
        danger: true,
        run: (v) => voidPayment(p.id, v.reason),
    });
    const creditStep = (p: Payment): Step => ({
        title: "Use the credit",
        summary: summary(p),
        text: `${formatMoney(p.credit)} will pay the oldest open installments.`,
        fields: [],
        confirmLabel: "Use the credit",
        run: () => applyCredit(p.id),
    });

    return (
        <>
            <ul className="divide-y divide-border rounded-card border border-border">
                {money.payments.map((p) => {
                    const voided = p.status === "VOIDED";
                    return (
                        <li key={p.id} className={cn("flex flex-wrap items-start gap-x-6 gap-y-2 px-4 py-3 text-small", voided && "bg-bg/60 text-ink-3")}>
                            <div className="w-32">
                                {p.receipt ? (
                                    <Link href={`/rent/receipts/${p.receipt.id}`} className="font-mono font-semibold text-primary-600 hover:underline">
                                        {p.receipt.code}
                                    </Link>
                                ) : (
                                    <span className="text-ink-3">No receipt</span>
                                )}
                                <p className="text-caption text-ink-3">
                                    <FormattedDate value={p.receivedOn} />
                                </p>
                            </div>
                            <div className="w-40">
                                <p className={cn("font-semibold", voided ? "line-through" : "text-ink")}>{formatMoney(p.amount)}</p>
                                <p className="text-caption text-ink-3">
                                    {METHOD_LABEL[p.method]}
                                    {p.reference && ` · ${p.reference}`}
                                </p>
                            </div>
                            <div className="min-w-48 flex-1">
                                {voided ? (
                                    <p>
                                        <Badge tone="danger">Void</Badge> {p.voidReason}
                                    </p>
                                ) : (
                                    <>
                                        {p.allocations.length > 0 && <p className="text-ink-2">Installment(s) {p.allocations.map((a) => `${a.installmentNumber} (${formatMoney(a.amount)})`).join(", ")}</p>}
                                        {p.credit > 0 && <Badge tone="primary">{formatMoney(p.credit)} credit</Badge>}
                                    </>
                                )}
                                <p className="text-caption text-ink-3">
                                    {p.recordedByName}
                                    {p.notes && ` · ${p.notes}`}
                                </p>
                            </div>
                            <RowMenu
                                items={[
                                    { label: "Use the credit", icon: Coins, hidden: !can.edit || p.credit <= 0 || !openRent, onSelect: () => setStep(creditStep(p)) },
                                    { label: "Void", icon: Ban, danger: true, hidden: !can.approve || voided || p.method === "CHEQUE" || p.method === "DEPOSIT", onSelect: () => setStep(voidStep(p)) },
                                ]}
                            />
                        </li>
                    );
                })}
            </ul>
            <StepDialog step={step} onClose={() => setStep(null)} />
        </>
    );
}
