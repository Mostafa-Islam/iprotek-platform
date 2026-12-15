"use client";
/**
 * File: features/leasing/owner-billing/components/generate-invoices-button.tsx
 * Purpose: "Generate invoices" (Step 40, owner-billing.create): choose a month → a draft for every management agreement whose
 *          period ends in it (quarterly ones in the last month of their quarter). Safe to repeat: the API skips what is
 *          already invoiced or still running, and the dialog shows the reasons. Agreements whose last finished period has no
 *          invoice yet are listed first.
 */
import { useState, useTransition } from "react";
import Link from "next/link";
import { FilePlus2, Loader2 } from "lucide-react";
import FormattedDate from "@/components/ui/formatted-date";
import Field, { inputClass } from "@/components/ui/form/field";
import Modal from "@/components/ui/modal";
import { cn } from "@/lib/utils";
import { generateInvoices } from "../actions";
import type { GenerateResult, OwnerBillingOptions } from "../types";

export default function GenerateInvoicesButton({ options }: { options: OwnerBillingOptions }) {
    const [open, setOpen] = useState(false);
    const [month, setMonth] = useState(options.suggestedMonth);
    const [result, setResult] = useState<GenerateResult | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    const start = () => {
        setMonth(options.suggestedMonth);
        setResult(null);
        setError(null);
        setOpen(true);
    };

    const run = () =>
        startTransition(async () => {
            setError(null);
            const answer = await generateInvoices(month);
            if (!answer.ok) return setError(answer.error);
            setResult(answer.data);
        });

    return (
        <>
            <button type="button" onClick={start} className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700">
                <FilePlus2 className="size-4" />
                Generate invoices
            </button>

            <Modal open={open} onClose={() => setOpen(false)} className="max-w-lg" icon={FilePlus2} title="Generate owner invoices" description="One draft per management agreement and period">
                <div className="space-y-4 overflow-y-auto p-6">
                    {result ? (
                        // ---------- What happened ----------
                        <div className="space-y-4 text-small">
                            <div>
                                <p className="font-medium text-ink">{result.created.length ? `${result.created.length} draft(s) made` : "No new draft"}</p>
                                <ul className="mt-1 space-y-1">
                                    {result.created.map((i) => (
                                        <li key={i.id}>
                                            <Link href={`/owner-invoices/${i.id}`} className="font-mono font-semibold text-primary-600 hover:underline">
                                                {i.code}
                                            </Link>{" "}
                                            <span className="text-ink-2">for {i.agreementCode}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                            {result.skipped.length > 0 && (
                                <div>
                                    <p className="font-medium text-ink">Skipped</p>
                                    <ul className="mt-1 space-y-1 text-ink-2">
                                        {result.skipped.map((s) => (
                                            <li key={s.agreementCode}>
                                                <span className="font-mono">{s.agreementCode}</span> — {s.reason}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                            {!result.created.length && !result.skipped.length && <p className="text-ink-2">No agreement has a billing period that ends in this month.</p>}
                        </div>
                    ) : (
                        <>
                            <Field label="Periods ending in" htmlFor="month" required hint="Quarterly agreements: the last month of the quarter">
                                <input id="month" type="month" max={options.today.slice(0, 7)} value={month} onChange={(e) => setMonth(e.target.value)} className={cn(inputClass, "h-10")} />
                            </Field>
                            {options.missing.length > 0 && (
                                <div className="rounded-control border border-warning-line bg-warning-soft px-4 py-3 text-small text-warning-ink">
                                    <p className="font-medium">Last period not invoiced yet</p>
                                    <ul className="mt-1 space-y-1">
                                        {options.missing.map((m) => (
                                            <li key={m.agreementId}>
                                                <button type="button" onClick={() => setMonth(m.periodEnd.slice(0, 7))} className="text-start hover:underline">
                                                    {m.agreementCode} · {m.ownerName}: <FormattedDate value={m.periodStart} /> → <FormattedDate value={m.periodEnd} />
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </>
                    )}
                </div>

                {/* ---------- Footer ---------- */}
                <div className="flex items-center justify-end gap-2 border-t border-border bg-bg/60 px-6 py-4">
                    {error && <p role="alert" className="me-auto text-small font-medium text-danger">{error}</p>}
                    <button type="button" onClick={() => setOpen(false)} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                        {result ? "Close" : "Cancel"}
                    </button>
                    {!result && (
                        <button type="button" onClick={run} disabled={pending || !month} className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60">
                            {pending && <Loader2 className="size-4 animate-spin" />}
                            Generate drafts
                        </button>
                    )}
                </div>
            </Modal>
        </>
    );
}
