/**
 * File: app/(company)/owner-statements/page.tsx
 * URL: /owner-statements  (?partyId=<owner> opens that owner)
 * Purpose: Owner statements (Leasing & Contracts module, owner-billing.view, Step 40, requirement #15): per owner and period —
 *          rent collected, what is taken off, net to the owner and whether it was paid. A statement comes with the period's
 *          invoice.
 */
import { Suspense } from "react";
import { forbidden } from "next/navigation";
import { z } from "zod";
import { KeyRound } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import OwnerStatementsTable from "@/features/leasing/owner-billing/components/owner-statements-table";
import { getOwnerStatements } from "@/features/leasing/owner-billing/data";
import { hasModule } from "@/lib/permissions";
import { pickOne } from "@/lib/url-filters";

export default function OwnerStatementsPage({ searchParams }: PageProps<"/owner-statements">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading owner statements…</p>}>
            <OwnerStatementsContent searchParams={searchParams} />
        </Suspense>
    );
}

async function OwnerStatementsContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const user = await getCurrentUser();
    if (!hasModule(user, "leasing")) return <EmptyState icon={KeyRound} title="Module not enabled" description="Leasing & Contracts isn't part of your company's subscription." />;
    if (!userCan(user, "owner-billing.view")) forbidden();

    const ownerId = pickOne((await searchParams).partyId, z.uuid());
    const statements = await getOwnerStatements();

    return (
        <>
            <PageHeader title="Owner Statements" description="Rent collected, what is taken off, and what goes to each owner per period" />
            {/* key: another ?partyId= starts with that owner */}
            <OwnerStatementsTable key={ownerId ?? "all"} data={statements} ownerId={statements.some((s) => s.ownerId === ownerId) ? ownerId : undefined} />
        </>
    );
}
