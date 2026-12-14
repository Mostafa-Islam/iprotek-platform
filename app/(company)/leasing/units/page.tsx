/**
 * File: app/(company)/leasing/units/page.tsx
 * URL: /leasing/units  (?state=LEASED|UNDER_OFFER|VACANT|OFF_MARKET — the dashboard's "Units for leasing" links; filtered
 *      by the API with the units list's own state rule; unknown values ignored)
 * Purpose: Units for leasing (Leasing & Contracts module, leasing.view, Step 38b): every real unit in the user's scope with
 *          its leasing state from the API (Leased · Under offer · Vacant · Off market), asking rent, current lease / open
 *          offer, and "Leasing data" (leasing.edit). Vacant = marked leasable and not leased / under offer.
 */
import { Suspense } from "react";
import { forbidden } from "next/navigation";
import { z } from "zod";
import { KeyRound } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import UrlFilterNote from "@/components/ui/url-filter-note";
import { getCurrentUser, userCan } from "@/features/auth/data";
import LeasableUnitsTable from "@/features/leasing/components/leasable-units-table";
import { getLeasableUnits } from "@/features/leasing/data";
import { UNIT_STATE_LABEL } from "@/features/leasing/tones";
import { UNIT_LEASING_STATES } from "@/features/leasing/types";
import { hasModule } from "@/lib/permissions";
import { pickOne } from "@/lib/url-filters";

export default function LeasingUnitsPage({ searchParams }: PageProps<"/leasing/units">) {
    return (
        <>
            <PageHeader title="Units for Leasing" description="Asking rent, furnishing and parking per unit — and who leases it now" />
            <Suspense fallback={<p className="text-ink-3">Loading units…</p>}>
                <UnitsContent searchParams={searchParams} />
            </Suspense>
        </>
    );
}

async function UnitsContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const user = await getCurrentUser();
    if (!hasModule(user, "leasing")) return <EmptyState icon={KeyRound} title="Module not enabled" description="Leasing & Contracts isn't part of your company's subscription." />;
    if (!userCan(user, "leasing.view")) forbidden();

    // State from the URL (checked; unknown → all)
    const state = pickOne((await searchParams).state, z.enum(UNIT_LEASING_STATES));
    const units = await getLeasableUnits({ state });
    return (
        <>
            <UrlFilterNote labels={state ? [UNIT_STATE_LABEL[state]] : []} clearHref="/leasing/units" />
            <LeasableUnitsTable data={units} canEdit={userCan(user, "leasing.edit")} urlFiltered={!!state} />
        </>
    );
}
