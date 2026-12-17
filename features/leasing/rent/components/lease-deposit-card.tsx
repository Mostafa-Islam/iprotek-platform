"use client";
/**
 * File: features/leasing/rent/components/lease-deposit-card.tsx
 * Purpose: Security deposit of a lease (Step 39, rent.view): agreed, held, "top-up due" (a renewal with a higher deposit), the
 *          amount a renewal will take over, the ledger, and the settlement after the lease ended: deductions → approval
 *          (rent.approve; not by who asked, four-eyes setting) → pay out (rent.edit). Amounts and rules come from the API.
 */
import { useState } from "react";
import { HandCoins, Plus } from "lucide-react";
import Badge from "@/components/ui/badge";
import FormattedDate from "@/components/ui/formatted-date";
import Modal from "@/components/ui/modal";
import { formatMoney } from "@/lib/format";
import { REASON_MIN } from "../../schema";
import { approveSettlement, dismissClaim, payOutSettlement, rejectSettlement } from "../actions";
import { DEDUCTION_LABEL, depositBadge, METHOD_LABEL, SETTLEMENT_LABEL, SETTLEMENT_TONE } from "../tones";
import type { DepositClaim, LeaseMoney, RentCan, Settlement } from "../types";
import DepositLedger, { depositFields, receiveDepositStep } from "./deposit-ledger";
import SettlementForm from "./settlement-form";
import StepDialog, { SMALL_BUTTON, SMALL_MAIN_BUTTON, type Step } from "./step-dialog";

export default function LeaseDepositCard({ money, can }: { money: LeaseMoney; can: RentCan }) {
    const [step, setStep] = useState<Step | null>(null);
    const [settling, setSettling] = useState(false);
    const d = money.deposit;
    const badge = depositBadge(d);
    const openSettlement = d.settlements.find((s) => s.status === "REQUESTED" || s.status === "APPROVED");

    const approve = (s: Settlement): Step => ({
        title: "Approve the refund",
        summary: `${formatMoney(s.refundAmount)} to refund · ${formatMoney(s.deductionTotal)} deducted`,
        fields: [{ name: "note", label: "Note", type: "textarea" }],
        confirmLabel: "Approve",
        run: (v) => approveSettlement(s.id, v.note),
    });
    const dismiss = (c: DepositClaim): Step => ({
        title: "Dismiss the proposed deduction",
        summary: `${formatMoney(c.amount)} · ${c.reason}`,
        fields: [{ name: "reason", label: "Reason", type: "textarea", required: true, min: REASON_MIN }],
        confirmLabel: "Dismiss",
        danger: true,
        run: (v) => dismissClaim(c.id, v.reason),
    });
    const reject = (s: Settlement): Step => ({
        title: "Reject the refund",
        summary: `${formatMoney(s.refundAmount)} to refund · ${formatMoney(s.deductionTotal)} deducted`,
        text: "The deposit stays held; a new settlement can be made.",
        fields: [{ name: "reason", label: "Reason", type: "textarea", required: true, min: REASON_MIN }],
        confirmLabel: "Reject",
        danger: true,
        run: (v) => rejectSettlement(s.id, v.reason),
    });
    const payOut = (s: Settlement): Step => ({
        title: s.refundAmount > 0 ? "Pay out the refund" : "Close the settlement",
        summary: s.refundAmount > 0 ? `${formatMoney(s.refundAmount)} to the tenant` : "Everything was deducted — nothing to refund",
        fields: s.refundAmount > 0 ? depositFields("on", "Refunded on", money.today) : [{ name: "on", label: "Closed on", type: "date", required: true, max: money.today, value: money.today }],
        confirmLabel: s.refundAmount > 0 ? "Mark refunded" : "Close",
        run: (v) => payOutSettlement(s.id, { refundedOn: v.on, method: v.method || null, reference: v.reference || null }),
    });

    return (
        <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <p className="text-h3 font-semibold text-ink">{formatMoney(d.heldAmount)}</p>
                    <p className="text-caption text-ink-3">Held{d.agreed !== undefined && ` of ${formatMoney(d.agreed)} agreed`}</p>
                </div>
                <Badge tone={badge.tone}>{badge.label}</Badge>
            </div>

            {/* ---------- Renewal: taken over, top-up ---------- */}
            {d.carriedOver > 0 && <p className="text-small text-ink-2">{formatMoney(d.carriedOver)} is held on the lease this one renews — it moves here on activation.</p>}
            {d.topUpDue > 0 && (
                <p className="rounded-control border border-warning-line bg-warning-soft px-3 py-2 text-small font-medium text-warning-ink">
                    {d.heldAmount + d.carriedOver > 0 ? "Deposit top-up due" : "Deposit due"}: {formatMoney(d.topUpDue)}
                </p>
            )}
            {d.state === "held" && d.agreed !== undefined && d.heldAmount > d.agreed && <p className="text-small text-ink-2">{formatMoney(d.heldAmount - d.agreed)} more than agreed is held — it stays until the settlement.</p>}

            <div className="flex flex-wrap gap-2">
                {can.create && d.canReceive && (d.topUpDue > 0 || !d.agreed) && (
                    <button type="button" onClick={() => setStep(receiveDepositStep({ contractId: money.contractId }, "Receive deposit", `${money.contractCode} · ${money.tenantName}`, money.today, d.topUpDue))} className={SMALL_BUTTON}>
                        <Plus className="size-4" />
                        Receive deposit
                    </button>
                )}
                {can.edit && d.canSettle && (
                    <button type="button" onClick={() => setSettling(true)} className={SMALL_MAIN_BUTTON}>
                        <HandCoins className="size-4" />
                        Settle deposit
                    </button>
                )}
            </div>

            {/* ---------- Deductions proposed by the move-out form (Step 43): used in the settlement, or dismissed ---------- */}
            {d.claims.map((c) => (
                <div key={c.id} className="rounded-control border border-warning-line bg-warning-soft px-3 py-2 text-small text-warning-ink">
                    <p className="flex justify-between gap-3 font-medium">
                        <span>Proposed: {c.reason}</span>
                        <span className="whitespace-nowrap">{formatMoney(c.amount)}</span>
                    </p>
                    <p className="mt-1 flex flex-wrap items-center justify-between gap-2 text-caption">
                        <span>
                            {c.sourceCode} · {c.createdByName}
                        </span>
                        {can.edit && (
                            <button type="button" onClick={() => setStep(dismiss(c))} className="font-medium underline">
                                Dismiss
                            </button>
                        )}
                    </p>
                </div>
            ))}

            <DepositLedger deposit={d} canVoid={can.approve && d.state !== "closed" && !openSettlement} onStep={setStep} />

            {/* ---------- Settlements (newest first) ---------- */}
            {d.settlements.map((s) => (
                <div key={s.id} className="space-y-2 rounded-control border border-border p-3 text-small">
                    <div className="flex items-center justify-between gap-2">
                        <Badge tone={SETTLEMENT_TONE[s.status]}>{SETTLEMENT_LABEL[s.status]}</Badge>
                        <span className="font-semibold text-ink">{formatMoney(s.refundAmount)}</span>
                    </div>
                    {s.deductions.map((x) => (
                        <p key={x.id} className="flex justify-between gap-3 text-ink-2">
                            <span>
                                {DEDUCTION_LABEL[x.kind]}: {x.reason}
                                {x.workOrderCode && ` (${x.workOrderCode})`}
                            </span>
                            <span className="whitespace-nowrap">− {formatMoney(x.amount)}</span>
                        </p>
                    ))}
                    <p className="text-caption text-ink-3">
                        Asked by {s.requestedByName}
                        {s.decidedByName && ` · ${s.status === "REJECTED" ? "rejected" : "approved"} by ${s.decidedByName}`}
                        {s.decisionNote && ` (${s.decisionNote})`}
                        {s.refundedOn && (
                            <>
                                {" "}
                                · paid out <FormattedDate value={s.refundedOn} />
                                {s.method && ` by ${METHOD_LABEL[s.method].toLowerCase()}`}
                                {s.reference && ` (${s.reference})`}
                            </>
                        )}
                    </p>
                    <div className="flex flex-wrap gap-2">
                        {s.status === "REQUESTED" && can.approve && !(money.settings.refundFourEyes && d.requestedByMe) && (
                            <button type="button" onClick={() => setStep(approve(s))} className={SMALL_MAIN_BUTTON}>
                                Approve
                            </button>
                        )}
                        {s.status === "REQUESTED" && can.approve && money.settings.refundFourEyes && d.requestedByMe && <p className="text-caption text-warning-ink">You asked for this refund — another approver must approve it.</p>}
                        {s.status === "APPROVED" && can.edit && (
                            <button type="button" onClick={() => setStep(payOut(s))} className={SMALL_MAIN_BUTTON}>
                                {s.refundAmount > 0 ? "Pay out" : "Close"}
                            </button>
                        )}
                        {(s.status === "REQUESTED" || s.status === "APPROVED") && can.approve && (
                            <button type="button" onClick={() => setStep(reject(s))} className={SMALL_BUTTON}>
                                Reject
                            </button>
                        )}
                    </div>
                </div>
            ))}

            <StepDialog step={step} onClose={() => setStep(null)} />
            <Modal open={settling} onClose={() => setSettling(false)} className="max-w-3xl" icon={HandCoins} title="Settle deposit" description={`${money.contractCode} · ${money.tenantName}`}>
                {d.id && <SettlementForm depositId={d.id} held={d.heldAmount} rentOwed={d.rentOwed} claims={d.claims} onClose={() => setSettling(false)} />}
            </Modal>
        </div>
    );
}
