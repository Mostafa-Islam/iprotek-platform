/**
 * File: app/(company)/my-services/page.tsx
 * URL: /my-services  (?sent=SRV-000123 after ordering)
 * Purpose: "My Services" for residents (my-services.view, Step 43): finished jobs to rate, what they ordered (cancel before the cut-off)
 *          and "Order a service". Logins that aren't a current resident get a short note.
 */
import { Suspense } from "react";
import Link from "next/link";
import { forbidden } from "next/navigation";
import { CheckCircle2, ConciergeBell } from "lucide-react";
import { z } from "zod";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import JobsToRate from "@/features/ratings/components/jobs-to-rate";
import { getMyRatings } from "@/features/ratings/data";
import MyRequestsList from "@/features/services/components/my-requests-list";
import { getMyServices } from "@/features/services/data";
import { hasModule } from "@/lib/permissions";
import { pickOne } from "@/lib/url-filters";
import { Tx } from "@/i18n/tx";

// Page shell: data is read inside <Suspense> (Cache Components)
export default function MyServicesPage({ searchParams }: PageProps<"/my-services">) {
    return (
        <Suspense fallback={<p className="text-ink-3"><Tx>Loading your services…</Tx></p>}>
            <MyServicesContent searchParams={searchParams} />
        </Suspense>
    );
}

async function MyServicesContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const [user, params] = await Promise.all([getCurrentUser(), searchParams]);
    if (!hasModule(user, "services")) return <EmptyState icon={ConciergeBell} title="Not available" description="Services aren't part of your building's portal yet." />;
    if (!userCan(user, "my-services.view")) forbidden();
    const [mine, ratings] = await Promise.all([getMyServices(), userCan(user, "ratings.create") ? getMyRatings() : undefined]);
    const sent = pickOne(params.sent, z.string().regex(/^SRV-\d+$/));
    const canOrder = mine.resident && userCan(user, "my-services.create") && !mine.blockedReason;

    return (
        <>
            <PageHeader
                title="My Services"
                description={mine.unitNumber ? `Services for ${mine.unitNumber}, ${mine.buildingName}` : "Services for your unit"}
                actions={
                    canOrder && (
                        <Link href="/order-service" className="inline-flex h-9 items-center gap-2 rounded-control bg-primary-600 px-4 font-medium text-white hover:bg-primary-700">
                            <ConciergeBell className="size-4" /> <Tx>Order a service</Tx>
                        </Link>
                    )
                }
            />
            {sent && mine.requests.some((r) => r.code === sent) && (
                <p role="status" className="mb-4 flex items-center gap-2 rounded-control border border-success-line bg-success-soft px-4 py-3 text-small font-medium text-success-ink">
                    <CheckCircle2 className="size-4" /> <Tx>{sent} {mine.requests.find((r) => r.code === sent)?.status === "REQUESTED" ? "sent — the office will confirm it" : "ordered"}</Tx>
                </p>
            )}
            {mine.blockedReason && <p role="alert" className="mb-4 rounded-control border border-danger-line bg-danger-soft px-4 py-3 text-small text-danger-ink"><Tx>New orders are blocked for your unit: {mine.blockedReason}</Tx></p>}
            {ratings && <JobsToRate jobs={ratings.waiting} />}
            {mine.resident ? <MyRequestsList requests={mine.requests} /> : <EmptyState icon={ConciergeBell} title="For residents" description="This page lists a resident's own orders. Office staff use the Service Requests page." />}
        </>
    );
}
