/**
 * File: app/(company)/commissions/page.tsx
 * URL: /commissions  (?view=due — still to pay to the agent, filtered by the API; unknown ignored)
 * Purpose: Agents' commissions (Leasing & Contracts module, owner-billing.view, Step 40, requirement #13): made when a lease that
 *          names an agent is activated; approve (four-eyes), paid to the agent, cancel. Owner-paid ones go on the owner's
 *          next invoice.
 */
import { Suspense } from "react";
import { forbidden } from "next/navigation";
import { z } from "zod";
import { KeyRound } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, getTimeZone, userCan } from "@/features/auth/data";
import CommissionsTable from "@/features/leasing/owner-billing/components/commissions-table";
import { getCommissions } from "@/features/leasing/owner-billing/data";
import { COMMISSION_VIEWS } from "@/features/leasing/owner-billing/types";
import ViewLinks from "@/features/leasing/rent/components/view-links";
import { todayKey } from "@/lib/format";
import { hasModule } from "@/lib/permissions";
import { pickOne } from "@/lib/url-filters";

export default function CommissionsPage({ searchParams }: PageProps<"/commissions">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading commissions…</p>}>
            <CommissionsContent searchParams={searchParams} />
        </Suspense>
    );
}

async function CommissionsContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const user = await getCurrentUser();
    if (!hasModule(user, "leasing")) return <EmptyState icon={KeyRound} title="Module not enabled" description="Leasing & Contracts isn't part of your company's subscription." />;
    if (!userCan(user, "owner-billing.view")) forbidden();

    const view = pickOne((await searchParams).view, z.enum(COMMISSION_VIEWS));
    const [commissions, tz] = await Promise.all([getCommissions({ view }), getTimeZone()]);
    const can = { create: userCan(user, "owner-billing.create"), edit: userCan(user, "owner-billing.edit"), approve: userCan(user, "owner-billing.approve") };

    return (
        <>
            <PageHeader title="Commissions" description="What agents and brokers get for the leases they brought" />
            <ViewLinks
                label="Commission view"
                links={[
                    { href: "/commissions?view=due", label: "To pay", active: view === "due" },
                    { href: "/commissions", label: "All", active: !view },
                ]}
            />
            <CommissionsTable data={commissions} today={todayKey(tz)} can={can} canOpenLease={userCan(user, "leasing.view")} />
        </>
    );
}
