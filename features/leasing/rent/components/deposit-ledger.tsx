"use client";
/**
 * File: features/leasing/rent/components/deposit-ledger.tsx
 * Purpose: The ledger of one deposit (Step 39): every entry (received, moved, deducted, refunded…) with its receipt; "Void" on
 *          a received amount (rent.approve) while the money is still held. Used by the lease card and the offer card.
 *          Also receiveDepositStep(): the "receive" dialog both cards open.
 */
import Link from "next/link";
import { Ban } from "lucide-react";
import FormattedDate from "@/components/ui/formatted-date";
import RowMenu from "@/components/ui/row-menu";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { REASON_MIN } from "../../schema";
import { receiveDeposit, voidDepositReceipt } from "../actions";
import { ENTRY_LABEL, METHOD_LABEL } from "../tones";
import { DEPOSIT_METHODS, type Deposit } from "../types";
import type { Step } from "./step-dialog";

const METHOD_OPTIONS = DEPOSIT_METHODS.map((value) => ({ value, label: METHOD_LABEL[value] }));

// Date + method + reference of a deposit paid in or out
export const depositFields = (dateName: string, dateLabel: string, today: string, methodRequired = true): Step["fields"] => [
    { name: dateName, label: dateLabel, type: "date", required: true, max: today, value: today },
    { name: "method", label: "Method", type: "select", required: methodRequired, options: METHOD_OPTIONS, value: methodRequired ? "BANK_TRANSFER" : "" },
    { name: "reference", label: "Reference", type: "text", hint: "Transfer or cheque number" },
];

export const receiveDepositStep = (target: { contractId: string } | { offerId: string }, title: string, summary: string, today: string, suggested?: number): Step => ({
    title,
    summary,
    fields: [{ name: "amount", label: "Amount (QAR)", type: "money", required: true, value: suggested ? suggested.toFixed(2) : "" }, ...depositFields("on", "Received on", today)],
    confirmLabel: "Save",
    run: (v) => receiveDeposit(target, { receivedOn: v.on, amount: Number(v.amount), method: v.method, reference: v.reference || null }),
});

type DepositLedgerProps = { deposit: Deposit; canVoid: boolean; onStep: (step: Step) => void };

export default function DepositLedger({ deposit, canVoid, onStep }: DepositLedgerProps) {
    if (!deposit.entries.length) return null;
    const depositId = deposit.id;
    return (
        <ul className="divide-y divide-border text-small">
            {deposit.entries.map((e) => (
                <li key={e.id} className="flex items-start gap-3 py-2">
                    <div className="min-w-0 flex-1">
                        <p className={cn("text-ink", e.voided && "text-ink-3 line-through")}>
                            {ENTRY_LABEL[e.type]}
                            {e.relatedCode && ` ${e.relatedCode}`}
                        </p>
                        <p className="text-caption text-ink-3">
                            <FormattedDate value={e.onDate} />
                            {e.method && ` · ${METHOD_LABEL[e.method]}`}
                            {e.reference && ` · ${e.reference}`}
                            {e.note && ` · ${e.note}`}
                        </p>
                        {e.receipt && (
                            <Link href={`/rent/receipts/${e.receipt.id}`} className="font-mono text-caption text-primary-600 hover:underline">
                                {e.receipt.code}
                            </Link>
                        )}
                    </div>
                    <span className={cn("whitespace-nowrap font-medium", e.amount < 0 ? "text-ink-2" : "text-success-ink")}>{e.amount < 0 ? `− ${formatMoney(-e.amount)}` : formatMoney(e.amount)}</span>
                    {canVoid && depositId && e.type === "RECEIVED" && !e.voided && deposit.heldAmount >= e.amount && (
                        <RowMenu
                            items={[
                                {
                                    label: "Void receipt",
                                    icon: Ban,
                                    danger: true,
                                    onSelect: () =>
                                        onStep({
                                            title: "Void deposit receipt",
                                            summary: `${e.receipt?.code ?? ""} · ${formatMoney(e.amount)}`,
                                            text: "For an amount recorded by mistake. The receipt stays, marked void.",
                                            fields: [{ name: "reason", label: "Reason", type: "textarea", required: true, min: REASON_MIN }],
                                            confirmLabel: "Void receipt",
                                            danger: true,
                                            run: (v) => voidDepositReceipt(depositId, e.id, v.reason),
                                        }),
                                },
                            ]}
                        />
                    )}
                </li>
            ))}
        </ul>
    );
}
