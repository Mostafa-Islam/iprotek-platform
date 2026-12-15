/**
 * File: app/(company)/owner-invoices/[id]/print/page.tsx
 * URL: /owner-invoices/<invoice id>/print
 * Purpose: The owner invoice on paper (owner-billing.view, Step 40): company and owner (Arabic names too), period, lines, total
 *          in QAR and English words. A draft says "DRAFT", a void one prints with a VOID stamp and the reason.
 */
import { Suspense } from "react";
import { forbidden, notFound } from "next/navigation";
import { KeyRound } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import FormattedDate from "@/components/ui/formatted-date";
import { getCurrentUser, userCan } from "@/features/auth/data";
import { getOwnerInvoice } from "@/features/leasing/owner-billing/data";
import PrintSheet from "@/features/leasing/rent/components/print-sheet";
import { formatMoney } from "@/lib/format";
import { hasModule } from "@/lib/permissions";

export default function OwnerInvoicePrintPage({ params }: PageProps<"/owner-invoices/[id]/print">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading the invoice…</p>}>
            <PrintContent params={params} />
        </Suspense>
    );
}

async function PrintContent({ params }: { params: Promise<{ id: string }> }) {
    const user = await getCurrentUser();
    if (!hasModule(user, "leasing")) return <EmptyState icon={KeyRound} title="Module not enabled" description="Leasing & Contracts isn't part of your company's subscription." />;
    if (!userCan(user, "owner-billing.view")) forbidden();

    const i = await getOwnerInvoice((await params).id);
    if (!i) notFound();
    // Stamp: not a valid invoice (yet / any more)
    const stamp = i.status === "VOID" ? "VOID" : i.status === "CANCELLED" ? "CANCELLED" : i.status === "DRAFT" ? "DRAFT" : null;

    return (
        <PrintSheet company={i.company} title="Invoice" code={i.code} backHref={`/owner-invoices/${i.id}`} backLabel={`Back to ${i.code}`}>
            {stamp && (
                <div className="my-4 rounded-control border-2 border-danger px-4 py-2 text-danger">
                    <p className="text-h2 font-bold tracking-widest">{stamp}</p>
                    {i.closeReason && <p className="text-small">{i.closeReason}</p>}
                </div>
            )}

            {/* ---------- Owner + period ---------- */}
            <div className="my-5 flex flex-wrap justify-between gap-4 text-small">
                <div>
                    <p className="text-ink-3">To</p>
                    <p className="font-semibold text-ink">{i.owner.name}</p>
                    {i.owner.nameAr && (
                        <p lang="ar" dir="rtl" className="text-start font-semibold text-ink">
                            {i.owner.nameAr}
                        </p>
                    )}
                    <p className="text-ink-2">
                        {i.owner.crNumber && `CR ${i.owner.crNumber} · `}
                        <span dir="ltr">{i.owner.phone}</span>
                    </p>
                </div>
                <div className="text-end">
                    <p className="text-ink-2">
                        {i.buildingName} · {i.agreementCode}
                    </p>
                    <p className="text-ink-2">
                        Period <FormattedDate value={i.periodStart} /> → <FormattedDate value={i.periodEnd} />
                    </p>
                    {i.issuedOn && (
                        <p className="text-ink-2">
                            Invoice date <FormattedDate value={i.issuedOn} />
                        </p>
                    )}
                </div>
            </div>

            {/* ---------- Lines ---------- */}
            <table className="w-full text-small">
                <thead className="border-b border-border-strong text-caption text-ink-3">
                    <tr>
                        <th className="py-2 text-start font-medium">Description</th>
                        <th className="py-2 text-start font-medium">Reference</th>
                        <th className="py-2 text-end font-medium">Amount</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-border">
                    {i.lines.map((l) => (
                        <tr key={l.id}>
                            <td className="py-2 pe-3 text-ink">{l.description}</td>
                            <td className="py-2 pe-3 text-ink-2">{l.reference}</td>
                            <td className="py-2 text-end whitespace-nowrap text-ink">{formatMoney(l.amount)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>

            <div className="my-5 rounded-control border border-border-strong px-5 py-4">
                <p className="text-h2 font-semibold text-ink">{formatMoney(i.total)}</p>
                <p className="text-small text-ink-2">{i.amountInWords}</p>
                {i.paid > 0 && (
                    <p className="mt-1 text-small text-ink-2">
                        Paid {formatMoney(i.paid)} · still to pay {formatMoney(i.balance)}
                    </p>
                )}
            </div>
            <p className="text-caption text-ink-3">
                Rent collected in the period: {formatMoney(i.rentCollected)}
                {i.rentCorrection !== 0 && ` · correction of earlier periods: ${formatMoney(i.rentCorrection)}`}
            </p>
            {i.notes && <p className="mt-3 whitespace-pre-line text-small text-ink-2">{i.notes}</p>}

            <footer className="mt-12 flex justify-between gap-10 text-small text-ink-2">
                <p className="flex-1 border-t border-border-strong pt-2">{i.issuedByName ? `Issued by: ${i.issuedByName}` : "Issued by"}</p>
                <p className="flex-1 border-t border-border-strong pt-2">Signature / stamp</p>
            </footer>
        </PrintSheet>
    );
}
