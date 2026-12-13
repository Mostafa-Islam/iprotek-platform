/**
 * File: app/(company)/leasing/units/page.tsx
 * URL: /leasing/units
 * Purpose: Units for leasing (Leasing & Contracts module, leasing.view, Step 38b): every real unit in the user's scope with
 *          its leasing state from the API (Leased · Under offer · Vacant · Off market), asking rent, current lease / open
 *          offer, and "Leasing data" (leasing.edit). Vacant = marked leasable and not leased / under offer.
 */
import { Suspense } from "react";
import { forbidden } from "next/navigation";
import { KeyRound } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import LeasableUnitsTable from "@/features/leasing/components/leasable-units-table";
import { getLeasableUnits } from "@/features/leasing/data";
import { hasModule } from "@/lib/permissions";

export default function LeasingUnitsPage() {
    return (
        <>
            <PageHeader title="Units for Leasing" description="Asking rent, furnishing and parking per unit — and who leases it now" />
            <Suspense fallback={<p className="text-ink-3">Loading units…</p>}>
                <UnitsContent />
            </Suspense>
        </>
    );
}

async function UnitsContent() {
    const user = await getCurrentUser();
    if (!hasModule(user, "leasing")) return <EmptyState icon={KeyRound} title="Module not enabled" description="Leasing & Contracts isn't part of your company's subscription." />;
    if (!userCan(user, "leasing.view")) forbidden();

    const units = await getLeasableUnits();
    return <LeasableUnitsTable data={units} canEdit={userCan(user, "leasing.edit")} />;
}
