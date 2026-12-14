/**
 * File: app/(company)/rent/receipts/[id]/page.tsx
 * URL: /rent/receipts/<receipt id>
 * Purpose: One receipt to print (RCPT-000001, rent.view, Step 39): rent payment or deposit — company (Arabic name too), payer,
 *          amount in figures and English words, method, what it paid. A voided one prints with a VOID stamp and the reason.
 *          Missing, another company's or outside the scope → 404 (the API decides).
 */
import { Suspense } from "react";
import { forbidden, notFound } from "next/navigation";
import { KeyRound } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import FormattedDate from "@/components/ui/formatted-date";
import { getCurrentUser, userCan } from "@/features/auth/data";
import PrintSheet from "@/features/leasing/rent/components/print-sheet";
import { getReceipt } from "@/features/leasing/rent/data";
import { RECEIPT_TITLE } from "@/features/leasing/rent/tones";
import { formatMoney } from "@/lib/format";
import { hasModule } from "@/lib/permissions";

export default function ReceiptPage({ params }: PageProps<"/rent/receipts/[id]">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading the receipt…</p>}>
            <ReceiptContent params={params} />
        </Suspense>
    );
}

async function ReceiptContent({ params }: { params: Promise<{ id: string }> }) {
    const user = await getCurrentUser();
    if (!hasModule(user, "leasing")) return <EmptyState icon={KeyRound} title="Module not enabled" description="Leasing & Contracts isn't part of your company's subscription." />;
    if (!userCan(user, "rent.view")) forbidden();

    const receipt = await getReceipt((await params).id);
    if (!receipt) notFound();

    const back = receipt.contract ? { href: `/contracts/${receipt.contract.id}?tab=payments`, label: `Back to ${receipt.contract.code}` } : receipt.offer ? { href: `/leasing/offers/${receipt.offer.id}`, label: `Back to ${receipt.offer.code}` } : { href: "/rent", label: "Rent Collection" };
    const rows = [
        { label: "Date", value: <FormattedDate value={receipt.date} /> },
        { label: "Received from", value: receipt.payerName },
        { label: "Unit", value: `${receipt.unitNumber} · ${receipt.buildingName}` },
        { label: receipt.contract ? "Lease" : "Offer", value: receipt.contract?.code ?? receipt.offer?.code },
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
