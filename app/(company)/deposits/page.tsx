/**
 * File: app/(company)/deposits/page.tsx
 * URL: /deposits  (?view=held|to-refund — filtered by the API; no view = all; unknown ignored)
 * Purpose: Deposits (Leasing & Contracts module, rent.view, Step 39, requirement #10): booking deposits on offers and security
 *          deposits on leases. "To refund" = the lease ended or the offer is off. Everything is done on the lease / offer page.
 */
import { Suspense } from "react";
import { forbidden } from "next/navigation";
import { z } from "zod";
import { KeyRound } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import DepositsTable from "@/features/leasing/rent/components/deposits-table";
import ViewLinks from "@/features/leasing/rent/components/view-links";
import { getDeposits } from "@/features/leasing/rent/data";
import { DEPOSIT_VIEW_LABEL } from "@/features/leasing/rent/tones";
import { DEPOSIT_VIEWS } from "@/features/leasing/rent/types";
import { hasModule } from "@/lib/permissions";
import { pickOne } from "@/lib/url-filters";

export default function DepositsPage({ searchParams }: PageProps<"/deposits">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading deposits…</p>}>
            <DepositsContent searchParams={searchParams} />
        </Suspense>
    );
}

async function DepositsContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const user = await getCurrentUser();
    if (!hasModule(user, "leasing")) return <EmptyState icon={KeyRound} title="Module not enabled" description="Leasing & Contracts isn't part of your company's subscription." />;
    if (!userCan(user, "rent.view")) forbidden();

    const view = pickOne((await searchParams).view, z.enum(DEPOSIT_VIEWS));
    const deposits = await getDeposits({ view });

    return (
        <>
            <PageHeader title="Deposits" description="Booking and security deposits held for prospects and tenants" />
            <ViewLinks
                label="Deposit view"
                links={[...DEPOSIT_VIEWS.map((v) => ({ href: `/deposits?view=${v}`, label: DEPOSIT_VIEW_LABEL[v], active: v === view })), { href: "/deposits", label: "All", active: !view }]}
            />
            <DepositsTable data={deposits} canOpenLease={userCan(user, "leasing.view")} />
        </>
    );
}
