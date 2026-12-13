/**
 * File: app/(company)/leasing/offers/page.tsx
 * URL: /leasing/offers  (?view=to-approve|open|expired — filtered by the API in the company time zone; unknown → all)
 * Purpose: Lease offers (Leasing & Contracts module, leasing.view, Step 38b): quick views (To approve first for approvers),
 *          search / status filters, links to the offer page where it is approved / accepted.
 */
import { Suspense } from "react";
import { forbidden } from "next/navigation";
import { z } from "zod";
import { KeyRound } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import OfferViewTabs from "@/features/leasing/components/offer-view-tabs";
import OffersTable from "@/features/leasing/components/offers-table";
import { getOffers } from "@/features/leasing/data";
import { OFFER_VIEWS } from "@/features/leasing/types";
import { hasModule } from "@/lib/permissions";
import { pickOne } from "@/lib/url-filters";

export default function OffersPage({ searchParams }: PageProps<"/leasing/offers">) {
    return (
        <>
            <PageHeader title="Offers" description="Terms offered to prospects — approve, record the answer, then make the contract" />
            <Suspense fallback={<p className="text-ink-3">Loading offers…</p>}>
                <OffersContent searchParams={searchParams} />
            </Suspense>
        </>
    );
}

async function OffersContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const user = await getCurrentUser();
    if (!hasModule(user, "leasing")) return <EmptyState icon={KeyRound} title="Module not enabled" description="Leasing & Contracts isn't part of your company's subscription." />;
    if (!userCan(user, "leasing.view")) forbidden();

    const params = await searchParams;
    const view = pickOne(params.view, z.enum(OFFER_VIEWS));
    const offers = await getOffers({ view });

    return (
        <>
            <OfferViewTabs active={view} />
            <OffersTable data={offers} />
        </>
    );
}
