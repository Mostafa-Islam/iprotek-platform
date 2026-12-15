/**
 * File: features/leasing/rent/components/receipt-sheet.tsx
 * Purpose: One receipt on paper (RCPT-000001): rent or deposit (Step 39) and owner payments (Step 40) — company (Arabic name
 *          too), payer, amount in figures and English words, method, what it paid. A voided one prints with a VOID stamp and the
 *          reason. Server component, used by /rent/receipts/<id> and /owner-invoices/receipts/<id>.
 */
import FormattedDate from "@/components/ui/formatted-date";
import { formatMoney } from "@/lib/format";
import { RECEIPT_TITLE } from "../tones";
import type { Receipt } from "../types";
import PrintSheet from "./print-sheet";

export default function ReceiptSheet({ receipt }: { receipt: Receipt }) {
    // Owner payments go back to their invoice, rent to the lease, booking deposits to the offer
    const back = receipt.invoice ? { href: `/owner-invoices/${receipt.invoice.id}`, label: `Back to ${receipt.invoice.code}` } : receipt.contract ? { href: `/contracts/${receipt.contract.id}?tab=payments`, label: `Back to ${receipt.contract.code}` } : receipt.offer ? { href: `/leasing/offers/${receipt.offer.id}`, label: `Back to ${receipt.offer.code}` } : { href: "/rent", label: "Rent Collection" };
    const rows = [
        { label: "Date", value: <FormattedDate value={receipt.date} /> },
        { label: "Received from", value: receipt.payerName },
        { label: receipt.unitNumber ? "Unit" : "Building", value: [receipt.unitNumber, receipt.buildingName].filter(Boolean).join(" · ") },
        receipt.invoice ? { label: "For invoice", value: `${receipt.invoice.code} (${receipt.contract?.code})` } : { label: receipt.contract ? "Lease" : "Offer", value: receipt.contract?.code ?? receipt.offer?.code },
        { label: "Method", value: `${receipt.method}${receipt.reference ? ` — ${receipt.reference}` : ""}` },
    ];

    return (
        <PrintSheet company={receipt.company} title={RECEIPT_TITLE[receipt.kind]} code={receipt.code} backHref={back.href} backLabel={back.label}>
            {/* ---------- VOID stamp ---------- */}
            {receipt.voided && (
                <div className="my-4 rounded-control border-2 border-danger px-4 py-2 text-danger">
                    <p className="text-h2 font-bold tracking-widest">VOID</p>
                    {receipt.voidReason && <p className="text-small">{receipt.voidReason}</p>}
                </div>
            )}

            <dl className="mt-5 divide-y divide-border">
                {rows.map((r) => (
                    <div key={r.label} className="flex justify-between gap-4 py-2.5 text-small">
                        <dt className="text-ink-3">{r.label}</dt>
                        <dd className="text-end font-medium text-ink">{r.value}</dd>
                    </div>
                ))}
            </dl>

            <div className="my-5 rounded-control border border-border-strong px-5 py-4">
                <p className="text-h2 font-semibold text-ink">{formatMoney(receipt.amount)}</p>
                <p className="text-small text-ink-2">{receipt.amountInWords}</p>
            </div>

            {receipt.periods.length > 0 && (
                <>
                    <p className="text-small font-medium text-ink">For rent</p>
                    <ul className="mt-1 divide-y divide-border text-small">
                        {receipt.periods.map((p) => (
                            <li key={p.number} className="flex justify-between gap-4 py-2">
                                <span className="text-ink-2">
                                    <FormattedDate value={p.periodStart} /> → <FormattedDate value={p.periodEnd} /> (installment {p.number})
                                </span>
                                <span className="font-medium text-ink">{formatMoney(p.amount)}</span>
                            </li>
                        ))}
                    </ul>
                </>
            )}

            <footer className="mt-12 flex justify-between gap-10 text-small text-ink-2">
                <p className="flex-1 border-t border-border-strong pt-2">Received by: {receipt.receivedByName}</p>
                <p className="flex-1 border-t border-border-strong pt-2">Signature / stamp</p>
            </footer>
        </PrintSheet>
    );
}
