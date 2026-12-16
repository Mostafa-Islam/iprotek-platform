/**
 * File: app/(company)/owner-statements/page.tsx
 * URL: /owner-statements  (?partyId=<owner> opens that owner; ?view=reports&month=YYYY-MM = the monthly reports)
 * Purpose: Owner statements (Leasing & Contracts module, owner-billing.view, Step 40, requirement #15): per owner and period —
 *          rent collected, what is taken off, net to the owner and whether it was paid. A statement comes with the period's
 *          invoice. Step 41 (#18): the "Monthly reports" view — the PDF per agreement and month, and its email to the owner.
 */
import { Suspense } from "react";
import { forbidden } from "next/navigation";
import { z } from "zod";
import { KeyRound } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import MonthlyReportsTable from "@/features/leasing/owner-billing/components/monthly-reports-table";
import OwnerStatementTabs from "@/features/leasing/owner-billing/components/owner-statement-tabs";
import OwnerStatementsTable from "@/features/leasing/owner-billing/components/owner-statements-table";
import { getMonthlyReports, getOwnerStatements } from "@/features/leasing/owner-billing/data";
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

    const query = await searchParams;
    if (query.view === "reports") {
        // No month → the API chooses the last finished one
        const list = await getMonthlyReports(pickOne(query.month, z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/)));
        return (
            <>
                <PageHeader title="Owner Statements" description="The monthly report of each owner: rent collected, our invoice, rent overdue and the next cheques" />
                <OwnerStatementTabs view="reports" />
                {list && <MonthlyReportsTable key={list.month} list={list} canSend={userCan(user, "owner-billing.edit")} />}
            </>
        );
    }

    const ownerId = pickOne(query.partyId, z.uuid());
    const statements = await getOwnerStatements();

    return (
        <>
            <PageHeader title="Owner Statements" description="Rent collected, what is taken off, and what goes to each owner per period" />
            <OwnerStatementTabs view="statements" />
            {/* key: another ?partyId= starts with that owner */}
            <OwnerStatementsTable key={ownerId ?? "all"} data={statements} ownerId={statements.some((s) => s.ownerId === ownerId) ? ownerId : undefined} />
        </>
    );
}
