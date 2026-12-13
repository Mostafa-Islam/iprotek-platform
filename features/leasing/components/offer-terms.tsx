/**
 * File: features/leasing/components/offer-terms.tsx
 * Purpose: The terms of one offer as the approver reads them: rent vs the unit's asking rent (below asking / free months
 *          are highlighted), payment, deposit, term (start → end from the API), valid until, special terms, decision.
 */
import FormattedDate from "@/components/ui/formatted-date";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { FREQUENCY_LABEL } from "../tones";
import type { Offer } from "../types";

export default function OfferTerms({ offer: o }: { offer: Offer }) {
    const below = o.askingRent !== undefined && o.monthlyRent < o.askingRent;
    const rows: { label: string; value: React.ReactNode; warn?: boolean }[] = [
        {
            label: "Monthly rent",
            value: (
                <>
                    {formatMoney(o.monthlyRent)}
                    {o.askingRent !== undefined && <span className="ms-2 text-caption text-ink-3">asking {formatMoney(o.askingRent)}</span>}
                </>
            ),
            warn: below,
        },
        { label: "Payment", value: `${FREQUENCY_LABEL[o.paymentFrequency]} · ${o.chequeCount} post-dated cheque(s)` },
        { label: "Security deposit", value: o.depositAmount !== undefined ? formatMoney(o.depositAmount) : "—" },
        { label: "Rent-free months", value: o.freeMonths > 0 ? `${o.freeMonths} at the start` : "None", warn: o.freeMonths > 0 },
        {
            label: "Term",
            value: (
                <>
                    <FormattedDate value={o.startDate} /> → <FormattedDate value={o.endDate} /> ({o.termMonths} months)
                </>
            ),
        },
        {
            label: "Valid until",
            value: (
                <>
                    <FormattedDate value={o.validUntil} />
                    {o.expired && <span className="ms-2 font-medium text-danger-ink">passed</span>}
                </>
            ),
            warn: o.expired,
        },
    ];

    return (
        <div className="space-y-4">
            {below && <p className="rounded-control border border-warning-line bg-warning-soft px-3 py-2 text-small text-warning-ink">Below the asking rent by {formatMoney(o.askingRent! - o.monthlyRent)} a month.</p>}
            <dl className="divide-y divide-border">
                {rows.map((r) => (
                    <div key={r.label} className="flex flex-wrap justify-between gap-2 py-2.5 first:pt-0">
                        <dt className="text-small text-ink-3">{r.label}</dt>
                        <dd className={cn("text-small font-medium text-end", r.warn ? "text-warning-ink" : "text-ink")}>{r.value}</dd>
                    </div>
                ))}
            </dl>
            {o.terms && (
                <div>
                    <p className="text-small text-ink-3">Special terms</p>
                    <p className="whitespace-pre-line text-small text-ink">{o.terms}</p>
                </div>
            )}
            {o.decidedByName && (
                <p className="rounded-control bg-bg px-3 py-2 text-small text-ink-2">
                    {o.status === "REJECTED" ? "Rejected" : "Decided"} by {o.decidedByName}
                    {o.decidedAt && (
                        <>
                            {" "}
                            · <FormattedDate value={o.decidedAt} time />
                        </>
                    )}
                    {o.decisionNote && <span className="block text-ink">“{o.decisionNote}”</span>}
                </p>
            )}
        </div>
    );
}
