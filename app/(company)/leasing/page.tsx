/**
 * File: app/(company)/leasing/page.tsx
 * URL: /leasing  (?new=1 = open "New Enquiry" — dashboard quick actions later)
 * Purpose: Leasing pipeline (Leasing & Contracts module, leasing.view, Step 38b): enquiries by stage (New · Viewing ·
 *          Offered) + the latest won / lost, filters, "New Enquiry" (leasing.create) and, for approvers, a strip with
 *          the offers waiting for approval. Rows come from the API inside the user's scope.
 */
import { Suspense } from "react";
import Link from "next/link";
import { forbidden } from "next/navigation";
import { ArrowRight, KeyRound, ShieldCheck } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import AddEnquiryButton from "@/features/leasing/components/add-enquiry-button";
import EnquiryBoard from "@/features/leasing/components/enquiry-board";
import { getEnquiries, getLeasingFormOptions, getOffers } from "@/features/leasing/data";
import { hasModule } from "@/lib/permissions";
import { pickFlag } from "@/lib/url-filters";

// Page shell: data and searchParams are read inside <Suspense> (Cache Components)
export default function LeasingPage({ searchParams }: PageProps<"/leasing">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading the pipeline…</p>}>
            <PipelineContent searchParams={searchParams} />
        </Suspense>
    );
}

async function PipelineContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const user = await getCurrentUser();
    if (!hasModule(user, "leasing")) {
        return <EmptyState icon={KeyRound} title="Module not enabled" description="Leasing & Contracts isn't part of your company's subscription." />;
    }
    if (!userCan(user, "leasing.view")) forbidden();

    const params = await searchParams;
    const canCreate = userCan(user, "leasing.create");
    const canApprove = userCan(user, "leasing.approve");
    const [enquiries, options, toApprove] = await Promise.all([getEnquiries(), canCreate ? getLeasingFormOptions() : undefined, canApprove ? getOffers({ view: "to-approve" }) : undefined]);

    return (
        <>
            <PageHeader
                title="Leasing Pipeline"
                description="Prospects from the first call to the signed lease"
                actions={options && <AddEnquiryButton options={options} defaultOpen={pickFlag(params.new)} />}
            />

            {/* Approvers: offers waiting for them */}
            {toApprove && toApprove.length > 0 && (
                <Link href="/leasing/offers?view=to-approve" className="mb-5 flex items-center gap-3 rounded-card border border-warning-line bg-warning-soft px-4 py-3 text-small font-medium text-warning-ink hover:shadow-card">
                    <ShieldCheck className="size-5" />
                    {toApprove.length} offer{toApprove.length === 1 ? "" : "s"} waiting for approval
                    <ArrowRight className="ms-auto size-4 rtl:rotate-180" />
                </Link>
            )}

            <EnquiryBoard data={enquiries} />
        </>
    );
}
