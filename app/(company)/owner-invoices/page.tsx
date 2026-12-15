/**
 * File: app/(company)/owner-invoices/page.tsx
 * URL: /owner-invoices  (?view=to-issue|unpaid&partyId=<owner> — filtered by the API; unknown ignored)
 * Purpose: Owner invoices (Leasing & Contracts module, owner-billing.view, Step 40, requirement #15): management fee, extra
 *          works and owner-paid commissions per agreement and period. "Generate invoices" (owner-billing.create).
 */
import { Suspense } from "react";
import { forbidden } from "next/navigation";
import { z } from "zod";
import { KeyRound } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import GenerateInvoicesButton from "@/features/leasing/owner-billing/components/generate-invoices-button";
import OwnerInvoicesTable from "@/features/leasing/owner-billing/components/owner-invoices-table";
import { getOwnerBillingOptions, getOwnerInvoices } from "@/features/leasing/owner-billing/data";
import { INVOICE_VIEW_LABEL } from "@/features/leasing/owner-billing/tones";
import { INVOICE_VIEWS } from "@/features/leasing/owner-billing/types";
import ViewLinks from "@/features/leasing/rent/components/view-links";
import { hasModule } from "@/lib/permissions";
import { pickOne } from "@/lib/url-filters";

export default function OwnerInvoicesPage({ searchParams }: PageProps<"/owner-invoices">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading owner invoices…</p>}>
            <OwnerInvoicesContent searchParams={searchParams} />
        </Suspense>
    );
}

async function OwnerInvoicesContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const user = await getCurrentUser();
    if (!hasModule(user, "leasing")) return <EmptyState icon={KeyRound} title="Module not enabled" description="Leasing & Contracts isn't part of your company's subscription." />;
    if (!userCan(user, "owner-billing.view")) forbidden();

    const params = await searchParams;
    const view = pickOne(params.view, z.enum(INVOICE_VIEWS));
    const partyId = pickOne(params.partyId, z.uuid());
    const [invoices, options] = await Promise.all([getOwnerInvoices({ view, partyId }), userCan(user, "owner-billing.create") ? getOwnerBillingOptions() : undefined]);

    return (
        <>
            <PageHeader title="Owner Invoices" description="Management fees, extra works and commissions billed to the owners" actions={options && <GenerateInvoicesButton options={options} />} />
            <ViewLinks
                label="Invoice view"
                links={[...INVOICE_VIEWS.map((v) => ({ href: `/owner-invoices?view=${v}`, label: INVOICE_VIEW_LABEL[v], active: v === view })), { href: "/owner-invoices", label: "All", active: !view }]}
            />
            <OwnerInvoicesTable data={invoices} />
        </>
    );
}
