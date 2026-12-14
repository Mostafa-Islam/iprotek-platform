/**
 * File: app/(company)/rent/page.tsx
 * URL: /rent  (?view=month|overdue|upcoming · ?aging=0-30|31-60|61-90|over-90 with view=overdue — filtered by the API with THE
 *      arrears rule, company time zone; no view = due this month; unknown values ignored)
 * Purpose: Rent Collection (Leasing & Contracts module, rent.view, Step 39): installments due this month / overdue with aging /
 *          next 30 days, with totals. A payment is recorded on the lease (Schedule tab).
 */
import { Suspense } from "react";
import { forbidden } from "next/navigation";
import { z } from "zod";
import { Banknote, CircleCheck, Clock, KeyRound } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import StatCard from "@/components/ui/stat-card";
import { getCurrentUser, userCan } from "@/features/auth/data";
import RentTable from "@/features/leasing/rent/components/rent-table";
import ViewLinks from "@/features/leasing/rent/components/view-links";
import { getRent } from "@/features/leasing/rent/data";
import { AGING_LABEL, RENT_VIEW_LABEL } from "@/features/leasing/rent/tones";
import { AGING_BUCKETS, RENT_VIEWS } from "@/features/leasing/rent/types";
import { formatMoney } from "@/lib/format";
import { hasModule } from "@/lib/permissions";
import { pickOne } from "@/lib/url-filters";

export default function RentPage({ searchParams }: PageProps<"/rent">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading rent…</p>}>
            <RentContent searchParams={searchParams} />
        </Suspense>
    );
}

async function RentContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const user = await getCurrentUser();
    if (!hasModule(user, "leasing")) return <EmptyState icon={KeyRound} title="Module not enabled" description="Leasing & Contracts isn't part of your company's subscription." />;
    if (!userCan(user, "rent.view")) forbidden();

    const params = await searchParams;
    const view = pickOne(params.view, z.enum(RENT_VIEWS)) ?? "month";
    const aging = view === "overdue" ? pickOne(params.aging, z.enum(AGING_BUCKETS)) : undefined;
    const { rows, totals, graceDays } = await getRent({ view, aging });

    return (
        <>
            <PageHeader title="Rent Collection" description={`Rent due, paid and late — late after ${graceDays} grace day(s)`} />
            <ViewLinks label="Rent view" links={RENT_VIEWS.map((v) => ({ href: `/rent?view=${v}`, label: RENT_VIEW_LABEL[v], active: v === view, warn: v === "overdue" }))} />
            {view === "overdue" && (
                <ViewLinks
                    label="Age of the debt"
                    links={[{ href: "/rent?view=overdue", label: "All ages", active: !aging }, ...AGING_BUCKETS.map((b) => ({ href: `/rent?view=overdue&aging=${b}`, label: AGING_LABEL[b], active: b === aging }))]}
                />
            )}

            {/* Totals of the whole view (API), also when the table is cut */}
            <div className="mb-5 grid gap-4 sm:grid-cols-3">
                <StatCard icon={Banknote} label="Installments" value={formatMoney(totals.amount)} caption={`${totals.count} installment(s)`} />
                <StatCard icon={CircleCheck} label="Paid" value={formatMoney(totals.paid)} tone="success" />
                <StatCard icon={Clock} label="Still to pay" value={formatMoney(totals.balance)} tone={view === "overdue" && totals.balance > 0 ? "danger" : "warning"} />
            </div>
            {totals.count > rows.length && <p className="mb-3 text-small text-ink-3">First {rows.length} of {totals.count} installments — the oldest due dates.</p>}
            <RentTable data={rows} canOpenLease={userCan(user, "leasing.view")} />
        </>
    );
}
