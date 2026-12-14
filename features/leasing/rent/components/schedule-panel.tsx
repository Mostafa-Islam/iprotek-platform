"use client";
/**
 * File: features/leasing/rent/components/schedule-panel.tsx
 * Purpose: "Schedule" tab of a lease (Step 39, rent.view): totals (billed, paid, to pay, overdue, tenant credit), the
 *          installments with their balance and "N days late" (from the API), "Record payment" (rent.create), "Waive"
 *          (rent.approve), the tenant statement link. No schedule yet: a signed lease shows the planned installments; an
 *          active one from before Step 39 gets "Generate schedule" (once, with "settled before the system up to").
 */
import { useState } from "react";
import Link from "next/link";
import { Banknote, CalendarRange, FileText, HandCoins, Wand2 } from "lucide-react";
import Badge from "@/components/ui/badge";
import EmptyState from "@/components/ui/empty-state";
import FormattedDate from "@/components/ui/formatted-date";
import Modal from "@/components/ui/modal";
import RowMenu from "@/components/ui/row-menu";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { REASON_MIN } from "../../schema";
import { generateSchedule, waiveInstallment } from "../actions";
import { INSTALLMENT_STATUS_LABEL, INSTALLMENT_STATUS_TONE } from "../tones";
import type { Installment, LeaseMoney, RentCan } from "../types";
import PaymentForm from "./payment-form";
import StepDialog, { SMALL_BUTTON, SMALL_MAIN_BUTTON, type Step } from "./step-dialog";

const cell = "px-4 py-3 text-start";

export default function SchedulePanel({ money, can }: { money: LeaseMoney; can: RentCan }) {
    const [step, setStep] = useState<Step | null>(null);
    const [paying, setPaying] = useState(false);
    const { installments, totals } = money;
    const open = installments.filter((i) => i.balance > 0);

    const generate: Step = {
        title: "Generate rent schedule",
        summary: `${money.contractCode} · ${money.preview.length} installment(s) from the contract's terms`,
        text: "This is done once. For a lease that was running before the system, say up to when the rent is already settled.",
        fields: [{ name: "settled", label: "Settled before the system up to", type: "date", max: money.today, hint: "Installments due on or before this day are closed as settled — empty = all of them are still to pay" }],
        confirmLabel: "Generate",
        run: (v) => generateSchedule(money.contractId, v.settled || null),
    };
    const waive = (i: Installment): Step => ({
        title: "Waive the rest",
        summary: `Installment ${i.number} · ${formatMoney(i.balance)} to pay`,
        text: "The tenant no longer owes this amount. What was already paid stays.",
        fields: [{ name: "reason", label: "Reason", type: "textarea", required: true, min: REASON_MIN }],
        confirmLabel: "Waive",
        danger: true,
        run: (v) => waiveInstallment(i.id, v.reason),
    });

    const dialogs = (
        <>
            <StepDialog step={step} onClose={() => setStep(null)} />
            <Modal open={paying} onClose={() => setPaying(false)} className="max-w-xl" icon={Banknote} title="Record payment" description={`${money.contractCode} · ${money.tenantName}`}>
                <PaymentForm contractId={money.contractId} open={open} today={money.today} onClose={() => setPaying(false)} />
            </Modal>
        </>
    );

    // ---------- No schedule yet ----------
    if (!installments.length) {
        return (
            <div className="space-y-4">
                {money.canGenerate && can.create && (
                    <button type="button" onClick={() => setStep(generate)} className={SMALL_MAIN_BUTTON}>
                        <Wand2 className="size-4" />
                        Generate schedule
                    </button>
                )}
                {money.preview.length ? (
                    <>
                        <p className="text-small text-ink-2">
                            {money.canGenerate ? "This lease has no rent schedule yet. These installments will be made:" : "Planned — the schedule is made when the lease is activated:"}
                        </p>
                        <div className="overflow-x-auto rounded-card border border-border">
                            <table className="w-full text-small">
                                <tbody className="divide-y divide-border">
                                    {money.preview.map((r) => (
                                        <tr key={r.number}>
                                            <td className={cn(cell, "w-12 text-ink-3")}>{r.number}</td>
                                            <td className={cell}>
                                                <FormattedDate value={r.periodStart} /> → <FormattedDate value={r.periodEnd} />
                                            </td>
                                            <td className={cn(cell, "text-end font-medium text-ink")}>{formatMoney(r.amount)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </>
                ) : (
                    <EmptyState icon={CalendarRange} title="No rent schedule" description="It is made when the lease is activated." />
                )}
                {dialogs}
            </div>
        );
    }

    const tiles = [
        { label: "Billed", value: totals.billed, tone: "text-ink" },
        { label: "Paid", value: totals.paid, tone: "text-success-ink" },
        { label: "Still to pay", value: totals.balance, tone: "text-ink" },
        { label: "Overdue", value: totals.overdue, tone: totals.overdue > 0 ? "text-danger" : "text-success-ink", hint: totals.overdueCount ? `${totals.overdueCount} installment(s)` : "Nothing late" },
        ...(totals.credit > 0 ? [{ label: "Tenant credit", value: totals.credit, tone: "text-primary-600", hint: "See Payments" }] : []),
    ];

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
                {can.create && open.length > 0 && (
                    <button type="button" onClick={() => setPaying(true)} className={SMALL_MAIN_BUTTON}>
                        <Banknote className="size-4" />
                        Record payment
                    </button>
                )}
                <Link href={`/contracts/${money.contractId}/statement`} className={SMALL_BUTTON}>
                    <FileText className="size-4" />
                    Tenant statement
                </Link>
                <p className="ms-auto text-caption text-ink-3">Late after {money.settings.graceDays} grace day(s)</p>
            </div>

            {/* ---------- Totals ---------- */}
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {tiles.map((t) => (
                    <div key={t.label} className="rounded-card border border-border bg-surface px-4 py-3">
                        <dt className="text-caption text-ink-3">{t.label}</dt>
                        <dd className={cn("text-body font-semibold", t.tone)}>{formatMoney(t.value)}</dd>
                        {t.hint && <dd className="text-caption text-ink-3">{t.hint}</dd>}
                    </div>
                ))}
            </dl>

            {/* ---------- Installments ---------- */}
            <div className="overflow-x-auto rounded-card border border-border">
                <table className="w-full text-small">
                    <thead className="border-b border-border bg-bg/60 text-overline font-semibold uppercase tracking-wider text-ink-3">
                        <tr>
                            {["#", "Period", "Due", "Amount", "Paid", "To pay", "Status", ""].map((h) => (
                                <th key={h} className={cell}>
                                    {h}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                        {installments.map((i) => (
                            <tr key={i.id} className={cn(i.overdue && "bg-danger-soft/30", i.status === "CANCELLED" && "text-ink-3")}>
                                <td className={cell}>{i.number}</td>
                                <td className={cell}>
                                    <FormattedDate value={i.periodStart} /> → <FormattedDate value={i.periodEnd} />
                                </td>
                                <td className={cell}>
                                    <FormattedDate value={i.dueDate} />
                                </td>
                                <td className={cell}>{formatMoney(i.amount)}</td>
                                <td className={cell}>{i.paid ? formatMoney(i.paid) : "—"}</td>
                                <td className={cn(cell, "font-medium", i.balance > 0 && "text-ink")}>{i.balance ? formatMoney(i.balance) : "—"}</td>
                                <td className={cell}>
                                    <div className="flex flex-wrap items-center gap-1">
                                        <Badge tone={INSTALLMENT_STATUS_TONE[i.status]}>{i.settledBefore ? "Settled before" : INSTALLMENT_STATUS_LABEL[i.status]}</Badge>
                                        {i.overdue && <Badge tone="danger">{i.daysLate} days late</Badge>}
                                    </div>
                                    {i.note && !i.settledBefore && <p className="mt-1 text-caption text-ink-3">{i.note}</p>}
                                </td>
                                <td className={cn(cell, "w-12")}>{can.approve && i.balance > 0 && <RowMenu items={[{ label: "Waive the rest", icon: HandCoins, danger: true, onSelect: () => setStep(waive(i)) }]} />}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            {dialogs}
        </div>
    );
}
