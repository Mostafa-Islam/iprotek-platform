/**
 * File: app/(company)/owner-statements/[id]/page.tsx
 * URL: /owner-statements/<invoice id>
 * Purpose: One owner statement, ready to print (owner-billing.view, Step 40): the rent received in the period, the fee, extra
 *          works and commissions taken off, what the owner already paid, and the net to the owner. Above the paper (not printed):
 *          notices and "Pay the owner" / "Void payment". All figures come from the API.
 */
import { Suspense } from "react";
import Link from "next/link";
import { forbidden, notFound } from "next/navigation";
import { CheckCircle2, KeyRound, TriangleAlert } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import FormattedDate from "@/components/ui/formatted-date";
import { getCurrentUser, getTimeZone, userCan } from "@/features/auth/data";
import RemittanceActions from "@/features/leasing/owner-billing/components/remittance-actions";
import { getOwnerStatement } from "@/features/leasing/owner-billing/data";
import PrintSheet from "@/features/leasing/rent/components/print-sheet";
import { METHOD_LABEL } from "@/features/leasing/rent/tones";
import { formatMoney, todayKey } from "@/lib/format";
import { hasModule } from "@/lib/permissions";
import { cn } from "@/lib/utils";

export default function OwnerStatementPage({ params }: PageProps<"/owner-statements/[id]">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading the statement…</p>}>
            <StatementContent params={params} />
        </Suspense>
    );
}

async function StatementContent({ params }: { params: Promise<{ id: string }> }) {
    const user = await getCurrentUser();
    if (!hasModule(user, "leasing")) return <EmptyState icon={KeyRound} title="Module not enabled" description="Leasing & Contracts isn't part of your company's subscription." />;
    if (!userCan(user, "owner-billing.view")) forbidden();

    const [s, tz] = await Promise.all([getOwnerStatement((await params).id), getTimeZone()]);
    if (!s) notFound();
    const f = s.statement;
    const can = { create: userCan(user, "owner-billing.create"), edit: userCan(user, "owner-billing.edit"), approve: userCan(user, "owner-billing.approve") };

    // The sum, top to bottom (− = taken off)
    const sum: { label: string; amount: number; off?: boolean }[] = [
        { label: "Rent collected in the period", amount: f.rentCollected },
        ...(f.rentCorrection !== 0 ? [{ label: "Correction of earlier periods", amount: f.rentCorrection }] : []),
        { label: "Management fee", amount: f.fee, off: true },
        ...(f.extraWorks ? [{ label: "Extra works", amount: f.extraWorks, off: true }] : []),
        ...(f.commissions ? [{ label: "Agent commissions", amount: f.commissions, off: true }] : []),
        ...(f.paidByOwner ? [{ label: "Already paid by the owner on the invoice", amount: f.paidByOwner }] : []),
    ];
    const apart = s.remittance && s.remittance.deducted === 0 && s.remittance.amount !== f.net; // paid in full, the invoice apart

    return (
        <>
            {/* ---------- Not printed: notices + actions ---------- */}
            <div className="mx-auto mb-4 max-w-3xl space-y-3 print:hidden">
                {s.status === "DRAFT" && (
                    <p className="flex items-center gap-2 rounded-control border border-warning-line bg-warning-soft px-4 py-3 text-small text-warning-ink">
                        <TriangleAlert className="size-4 shrink-0" />
                        <span>
                            Draft — the figures can still change. Issue{" "}
                            <Link href={`/owner-invoices/${s.id}`} className="font-mono font-semibold hover:underline">
                                {s.code}
                            </Link>{" "}
                            before you pay the owner.
                        </span>
                    </p>
                )}
                {s.changedSince !== 0 && (
                    <p role="alert" className="flex items-center gap-2 rounded-control border border-warning-line bg-warning-soft px-4 py-3 text-small text-warning-ink">
                        <TriangleAlert className="size-4 shrink-0" />
                        The rent of this period changed by {formatMoney(s.changedSince)} after the invoice was issued. It is corrected on the owner&apos;s next invoice.
                    </p>
                )}
                {s.remittance && (
                    <p className="flex items-center gap-2 rounded-control border border-success-line bg-success-soft px-4 py-3 text-small text-success-ink">
                        <CheckCircle2 className="size-4 shrink-0" />
                        <span>
                            {formatMoney(s.remittance.amount)} paid to the owner on <FormattedDate value={s.remittance.paidOn} /> by {s.remittance.recordedByName}
                            {s.remittance.notes && ` — ${s.remittance.notes}`}
                        </span>
                    </p>
                )}
                <div className="flex flex-wrap justify-end gap-2">
                    <RemittanceActions statement={s} today={todayKey(tz)} can={can} />
                </div>
            </div>

            <PrintSheet company={s.company} title="Owner statement" code={s.code} backHref="/owner-statements" backLabel="Owner statements">
                <div className="my-5 flex flex-wrap justify-between gap-4 text-small">
                    <div>
                        <p className="font-semibold text-ink">{s.owner.name}</p>
                        {s.owner.nameAr && (
                            <p lang="ar" dir="rtl" className="text-start font-semibold text-ink">
                                {s.owner.nameAr}
                            </p>
                        )}
                        <p className="text-ink-2">
                            {s.buildingName} · {s.unitNumbers.length ? `${s.unitNumbers.length} unit(s)` : "whole building"} · {s.agreementCode}
                        </p>
                    </div>
                    <p className="text-end text-ink-2">
                        <FormattedDate value={s.periodStart} /> → <FormattedDate value={s.periodEnd} />
                        {s.status === "DRAFT" && <span className="block font-bold tracking-widest text-danger">DRAFT</span>}
                    </p>
                </div>

                {/* ---------- Summary ---------- */}
                <table className="w-full text-small">
                    <tbody className="divide-y divide-border">
                        {sum.map((r) => (
                            <tr key={r.label}>
                                <td className="py-2 text-ink">{r.label}</td>
                                <td className="py-2 text-end whitespace-nowrap text-ink">
                                    {r.off && "− "}
                                    {formatMoney(r.amount)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                <div className="my-5 rounded-control border border-border-strong px-5 py-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="font-semibold text-ink">{s.remittance ? "Paid to the owner" : "Net to the owner"}</p>
                        <p className="text-h2 font-semibold text-ink">{formatMoney(s.remittance ? s.remittance.amount : f.net)}</p>
                    </div>
                    <p className="text-small text-ink-2">{s.netInWords}</p>
                    {apart && <p className="mt-1 text-small text-ink-2">The full rent was paid over — invoice {s.code} is paid apart.</p>}
                    {f.ownerOwes > 0 && <p className="mt-1 text-small text-danger">The rent doesn&apos;t cover the invoice: {formatMoney(f.ownerOwes)} is to pay by the owner.</p>}
                    {s.remittance && (
                        <p className="mt-1 text-small text-ink-2">
                            <FormattedDate value={s.remittance.paidOn} />
                            {s.remittance.method && ` · ${s.remittance.method}`}
                            {s.remittance.reference && ` · ${s.remittance.reference}`}
                        </p>
                    )}
                </div>

                {/* ---------- Rent received ---------- */}
                <h2 className="text-small font-semibold text-ink">Rent received</h2>
                <table className="mt-1 w-full text-small">
                    <thead className="border-b border-border-strong text-caption text-ink-3">
                        <tr>
                            {["Date", "Unit", "Tenant", "Receipt", "Amount"].map((h, i) => (
                                <th key={h} className={cn("py-2 font-medium", i === 4 ? "text-end" : "text-start")}>
                                    {h}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                        {s.payments.map((p) => (
                            <tr key={p.id}>
                                <td className="py-2 pe-3 whitespace-nowrap">
                                    <FormattedDate value={p.receivedOn} />
                                </td>
                                <td className="py-2 pe-3">{p.unitNumber}</td>
                                <td className="py-2 pe-3 text-ink">
                                    {p.tenantName} <span className="text-caption text-ink-3">{p.contractCode}</span>
                                </td>
                                <td className="py-2 pe-3 text-ink-2">{p.receiptCode ?? METHOD_LABEL[p.method]}</td>
                                <td className="py-2 text-end whitespace-nowrap">{formatMoney(p.amount)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {!s.payments.length && <p className="py-4 text-center text-small text-ink-3">No rent was received in this period.</p>}

                {/* ---------- Taken off: the invoice lines ---------- */}
                <h2 className="mt-6 text-small font-semibold text-ink">Invoice {s.code}</h2>
                <ul className="mt-1 divide-y divide-border text-small">
                    {s.lines.map((l) => (
                        <li key={l.id} className="flex justify-between gap-4 py-2">
                            <span className="text-ink-2">
                                {l.description}
                                {l.reference && ` · ${l.reference}`}
                            </span>
                            <span className="whitespace-nowrap text-ink">{formatMoney(l.amount)}</span>
                        </li>
                    ))}
                </ul>
            </PrintSheet>
        </>
    );
}
