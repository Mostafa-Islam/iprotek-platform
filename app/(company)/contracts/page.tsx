/**
 * File: app/(company)/contracts/page.tsx
 * URL: /contracts  (?kind=TENANT_LEASE|MANAGEMENT · ?expiring=90|60|30|ended — filtered by the API with THE expiry rule,
 *      company time zone; unknown values ignored · ?new=1 = open "New Contract" — dashboard quick actions)
 * Purpose: Contracts (Leasing & Contracts module, leasing.view, Step 38b-2): tenant leases and owner management agreements
 *          in the user's scope, kind / expiry links, search / building / status filters, "New Contract" (leasing.create).
 */
import { Suspense } from "react";
import { forbidden } from "next/navigation";
import { z } from "zod";
import { KeyRound } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import ContractViewTabs from "@/features/leasing/components/contract-view-tabs";
import ContractsTable from "@/features/leasing/components/contracts-table";
import NewContractButton from "@/features/leasing/components/new-contract-button";
import { getContracts, getLeasingFormOptions } from "@/features/leasing/data";
import { EXPIRING_FILTERS } from "@/features/leasing/types";
import { hasModule } from "@/lib/permissions";
import { pickFlag, pickOne } from "@/lib/url-filters";

export default function ContractsPage({ searchParams }: PageProps<"/contracts">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading contracts…</p>}>
            <ContractsContent searchParams={searchParams} />
        </Suspense>
    );
}

async function ContractsContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const user = await getCurrentUser();
    if (!hasModule(user, "leasing")) return <EmptyState icon={KeyRound} title="Module not enabled" description="Leasing & Contracts isn't part of your company's subscription." />;
    if (!userCan(user, "leasing.view")) forbidden();

    // Kind and expiry from the URL (checked; unknown → all)
    const params = await searchParams;
    const kind = pickOne(params.kind, z.enum(["TENANT_LEASE", "MANAGEMENT"]));
    const expiring = pickOne(params.expiring, z.enum(EXPIRING_FILTERS));
    const [contracts, options] = await Promise.all([getContracts({ kind, expiring }), userCan(user, "leasing.create") ? getLeasingFormOptions() : undefined]);

    return (
        <>
            <PageHeader
                title="Contracts"
                description="Tenant leases and owner management agreements — sign, activate, renew, end"
                actions={options && <NewContractButton options={options} defaultOpen={pickFlag(params.new)} />}
            />
            <ContractViewTabs kind={kind} expiring={expiring} />
            <ContractsTable data={contracts} />
        </>
    );
}
