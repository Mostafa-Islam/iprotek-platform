/**
 * File: app/(company)/owner-invoices/[id]/page.tsx
 * URL: /owner-invoices/<invoice id>
 * Purpose: One owner invoice (owner-billing.view, Step 40): lines, payments, what it was calculated from, and the buttons of its
 *          state (invoice-actions.tsx). A draft whose rent changed says "out of date". Links to the print page and the
 *          statement. Missing, another company's or outside the scope → 404 (the API decides).
 */
import { Suspense } from "react";
import Link from "next/link";
import { forbidden, notFound } from "next/navigation";
import { Banknote, Calculator, KeyRound, Printer, ReceiptText, TriangleAlert } from "lucide-react";
import Badge from "@/components/ui/badge";
import DetailHeader from "@/components/ui/detail-header";
import EmptyState from "@/components/ui/empty-state";
import FormattedDate from "@/components/ui/formatted-date";
import SectionCard from "@/components/ui/section-card";
import { getCurrentUser, getTimeZone, userCan } from "@/features/auth/data";
import InvoiceActions from "@/features/leasing/owner-billing/components/invoice-actions";
import OwnerPayments from "@/features/leasing/owner-billing/components/owner-payments";
import { getOwnerInvoice } from "@/features/leasing/owner-billing/data";
import { INVOICE_STATUS_LABEL, INVOICE_STATUS_TONE, LINE_LABEL } from "@/features/leasing/owner-billing/tones";
import { formatMoney, todayKey } from "@/lib/format";
import { hasModule } from "@/lib/permissions";

const LINK_BUTTON = "inline-flex h-9 items-center gap-2 rounded-control border border-border bg-surface px-4 text-small font-medium text-ink-2 hover:bg-bg";

export default function OwnerInvoicePage({ params }: PageProps<"/owner-invoices/[id]">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading the invoice…</p>}>
            <OwnerInvoiceContent params={params} />
        </Suspense>
    );
}

async function OwnerInvoiceContent({ params }: { params: Promise<{ id: string }> }) {
    const user = await getCurrentUser();
    if (!hasModule(user, "leasing")) return <EmptyState icon={KeyRound} title="Module not enabled" description="Leasing & Contracts isn't part of your company's subscription." />;
    if (!userCan(user, "owner-billing.view")) forbidden();

    const [invoice, tz] = await Promise.all([getOwnerInvoice((await params).id), getTimeZone()]);
    if (!invoice) notFound();
    const can = { create: userCan(user, "owner-billing.create"), edit: userCan(user, "owner-billing.edit"), approve: userCan(user, "owner-billing.approve") };
    const closed = invoice.status === "CANCELLED" || invoice.status === "VOID";

    const facts = [
        { label: "Owner", value: userCan(user, "leasing.view") ? <Link href={`/leasing/parties/${invoice.ownerId}`} className="text-primary-600 hover:underline">{invoice.ownerName}</Link> : invoice.ownerName },
        { label: "Agreement", value: userCan(user, "leasing.view") ? <Link href={`/contracts/${invoice.agreementId}`} className="font-mono text-primary-600 hover:underline">{invoice.agreementCode}</Link> : invoice.agreementCode },
        { label: "Place", value: `${invoice.buildingName} · ${invoice.unitNumbers.length ? `${invoice.unitNumbers.length} unit(s)` : "whole building"}` },
        { label: "Period", value: <><FormattedDate value={invoice.periodStart} /> → <FormattedDate value={invoice.periodEnd} /></> },
        { label: "Fee", value: invoice.feeType === "PERCENT" ? `${invoice.feeValue}% of the rent collected` : `${formatMoney(invoice.feeValue)} per period` },
        { label: "Rent collected", value: formatMoney(invoice.rentCollected) },
        ...(invoice.rentCorrection !== 0 ? [{ label: "Correction of earlier periods", value: formatMoney(invoice.rentCorrection) }] : []),
        ...(invoice.issuedOn ? [{ label: "Issued", value: <><FormattedDate value={invoice.issuedOn} /> · {invoice.issuedByName}</> }] : []),
    ];

    return (
        <>
            <DetailHeader
                backHref="/owner-invoices"
                title={invoice.code}
                subtitle={`${invoice.ownerName} · ${invoice.buildingName}`}
                badges={
                    <Badge tone={INVOICE_STATUS_TONE[invoice.status]} dot>
                        {INVOICE_STATUS_LABEL[invoice.status]}
                    </Badge>
                }
                actions={
                    <>
                        {!closed && (
                            <Link href={`/owner-statements/${invoice.id}`} className={LINK_BUTTON}>
                                <ReceiptText className="size-4" /> Statement
                            </Link>
                        )}
                        <Link href={`/owner-invoices/${invoice.id}/print`} className={LINK_BUTTON}>
                            <Printer className="size-4" /> Print
                        </Link>
                        <InvoiceActions invoice={invoice} today={todayKey(tz)} can={can} />
                    </>
                }
            />

            {/* ---------- Notices ---------- */}
            {invoice.outOfDate && (
                <p role="alert" className="mb-4 flex items-center gap-2 rounded-control border border-warning-line bg-warning-soft px-4 py-3 text-small text-warning-ink">
                    <TriangleAlert className="size-4 shrink-0" />
                    The rent collected or the commissions changed since this draft was made — recalculate it before you issue it.
                </p>
            )}
            {closed && invoice.closeReason && (
                <p className="mb-4 rounded-control border border-border bg-bg px-4 py-3 text-small text-ink-2">
                    {INVOICE_STATUS_LABEL[invoice.status]} by {invoice.closedByName}: {invoice.closeReason}
                </p>
            )}

            <div className="grid gap-6 lg:grid-cols-3">
                <div className="lg:col-span-2">
                    <SectionCard icon={ReceiptText} title="Lines" description={invoice.status === "DRAFT" ? "Fee and commissions are automatic" : "Frozen when it was issued"}>
                        <ul className="divide-y divide-border">
                            {invoice.lines.map((l) => (
                                <li key={l.id} className="flex items-start justify-between gap-4 py-3 first:pt-0">
                                    <div>
                                        <p className="text-small font-medium text-ink">{l.description}</p>
                                        <p className="text-caption text-ink-3">
                                            {LINE_LABEL[l.kind]}
                                            {l.reference && ` · ${l.reference}`}
                                        </p>
                                    </div>
                                    <p className="text-small font-semibold whitespace-nowrap text-ink">{formatMoney(l.amount)}</p>
                                </li>
                            ))}
                        </ul>
                        <div className="mt-2 flex justify-between border-t border-border-strong pt-3">
                            <p className="font-semibold text-ink">Total</p>
                            <p className="text-h3 font-semibold text-ink">{formatMoney(invoice.total)}</p>
                        </div>
                        {invoice.notes && <p className="mt-3 whitespace-pre-line rounded-control bg-bg px-3 py-2 text-small text-ink-2">{invoice.notes}</p>}
                    </SectionCard>
                </div>

                <div className="space-y-6">
                    <SectionCard icon={Banknote} title="Payments" description={invoice.status === "DRAFT" ? "After it is issued" : `${formatMoney(invoice.balance)} still to pay`}>
                        <OwnerPayments payments={invoice.payments} canVoid={can.approve} />
                    </SectionCard>
                    <SectionCard icon={Calculator} title="Calculated from">
                        <dl className="divide-y divide-border">
                            {facts.map((f) => (
                                <div key={f.label} className="flex flex-wrap justify-between gap-2 py-2.5 first:pt-0">
                                    <dt className="text-small text-ink-3">{f.label}</dt>
                                    <dd className="text-end text-small font-medium text-ink">{f.value}</dd>
                                </div>
                            ))}
                        </dl>
                    </SectionCard>
                </div>
            </div>
        </>
    );
}
