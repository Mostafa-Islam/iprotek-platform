/**
 * File: app/(company)/contracts/[id]/statement/page.tsx
 * URL: /contracts/<id>/statement
 * Purpose: Tenant statement of one lease to print (rent.view, Step 39): rent charged, payments received and the running balance up
 *          to today, plus the deposit held. All lines and balances come from the API. Missing / outside the scope → 404.
 */
import { Suspense } from "react";
import { forbidden, notFound } from "next/navigation";
import { KeyRound } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import FormattedDate from "@/components/ui/formatted-date";
import { getCurrentUser, userCan } from "@/features/auth/data";
import PrintSheet from "@/features/leasing/rent/components/print-sheet";
import { getStatement } from "@/features/leasing/rent/data";
import { formatMoney } from "@/lib/format";
import { hasModule } from "@/lib/permissions";
import { cn } from "@/lib/utils";

export default function StatementPage({ params }: PageProps<"/contracts/[id]/statement">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading the statement…</p>}>
            <StatementContent params={params} />
        </Suspense>
    );
}

async function StatementContent({ params }: { params: Promise<{ id: string }> }) {
    const user = await getCurrentUser();
    if (!hasModule(user, "leasing")) return <EmptyState icon={KeyRound} title="Module not enabled" description="Leasing & Contracts isn't part of your company's subscription." />;
    if (!userCan(user, "rent.view")) forbidden();

    const s = await getStatement((await params).id);
    if (!s) notFound();
    const owes = s.balance > 0;

    return (
        <PrintSheet company={s.company} title="Tenant statement" code={s.contract.code} backHref={`/contracts/${s.contract.id}?tab=schedule`} backLabel={`Back to ${s.contract.code}`}>
            <div className="my-5 flex flex-wrap justify-between gap-4 text-small">
                <div>
                    <p className="font-semibold text-ink">{s.tenantName}</p>
                    <p className="text-ink-2">
                        {s.unitNumber} · {s.buildingName}
                    </p>
                    <p className="text-ink-3">
                        <FormattedDate value={s.contract.startDate} /> → <FormattedDate value={s.contract.endDate} />
                        {s.contract.monthlyRent !== undefined && ` · ${formatMoney(s.contract.monthlyRent)} / month`}
                    </p>
                </div>
                <div className="text-end">
                    <p className="text-ink-3">
                        {owes ? "Balance to pay" : s.balance < 0 ? "Paid ahead" : "Balance"} on <FormattedDate value={s.today} />
                    </p>
                    <p className={cn("text-h3 font-semibold", owes ? "text-danger" : "text-success-ink")}>{formatMoney(Math.abs(s.balance))}</p>
                </div>
            </div>

            <table className="w-full text-small">
                <thead className="border-b border-border-strong text-caption text-ink-3">
                    <tr>
                        {["Date", "Description", "Charge", "Received", "Balance"].map((h, i) => (
                            <th key={h} className={cn("py-2 font-medium", i > 1 ? "text-end" : "text-start")}>
                                {h}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y divide-border">
                    {s.lines.map((l, i) => (
                        <tr key={i}>
                            <td className="py-2 pe-3 whitespace-nowrap">
                                <FormattedDate value={l.date} />
                            </td>
                            <td className="py-2 pe-3 text-ink">{l.text}</td>
                            <td className="py-2 text-end">{l.charge !== undefined ? formatMoney(l.charge) : ""}</td>
                            <td className="py-2 text-end">{l.credit !== undefined ? formatMoney(l.credit) : ""}</td>
                            <td className="py-2 text-end font-medium text-ink">{l.balance < 0 ? `− ${formatMoney(-l.balance)}` : formatMoney(l.balance)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
            {!s.lines.length && <p className="py-6 text-center text-small text-ink-3">Nothing was due or paid yet.</p>}
            <p className="mt-5 border-t border-border pt-3 text-small text-ink-2">Security deposit held: {formatMoney(s.depositHeld)} (not part of the balance)</p>
        </PrintSheet>
    );
}
