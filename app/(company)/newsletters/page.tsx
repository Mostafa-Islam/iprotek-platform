/**
 * File: app/(company)/newsletters/page.tsx
 * URL: /newsletters  (?new=1 = open "New Newsletter")
 * Purpose: Newsletters and memos for the office (Communication module, newsletters.view, Step 42): drafts, scheduled and sent ones in the
 *          user's scope, with the delivery numbers. Residents read theirs on /messages.
 */
import { Suspense } from "react";
import { forbidden } from "next/navigation";
import { Newspaper } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import NewslettersTable, { AddNewsletterButton } from "@/features/communication/components/newsletters-table";
import { getCommunicationOptions, getNewsletters } from "@/features/communication/data";
import { hasModule } from "@/lib/permissions";
import { pickFlag } from "@/lib/url-filters";

// Page shell: data is read inside <Suspense> (Cache Components)
export default function NewslettersPage({ searchParams }: PageProps<"/newsletters">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading newsletters…</p>}>
            <NewslettersContent searchParams={searchParams} />
        </Suspense>
    );
}

async function NewslettersContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const user = await getCurrentUser();
    if (!hasModule(user, "communication")) return <EmptyState icon={Newspaper} title="Module not enabled" description="Communication isn't part of your company's subscription." />;
    if (!userCan(user, "newsletters.view")) forbidden();

    const params = await searchParams;
    const [newsletters, options] = await Promise.all([getNewsletters(), userCan(user, "newsletters.create") ? getCommunicationOptions() : undefined]);

    return (
        <>
            <PageHeader title="Newsletters" description="Newsletters and memos to the residents' Messages and by email" actions={options && <AddNewsletterButton options={options} defaultOpen={pickFlag(params.new)} />} />
            <NewslettersTable data={newsletters} />
        </>
    );
}
