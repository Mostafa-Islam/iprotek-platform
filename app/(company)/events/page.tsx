/**
 * File: app/(company)/events/page.tsx
 * URL: /events  (?new=1 = open "New Event")
 * Purpose: Events for the office (Communication module, events.view, Step 42): drafts, published, past and cancelled ones in the user's
 *          scope, with the places taken. Residents see theirs on /dashboard and /my-events.
 */
import { Suspense } from "react";
import { forbidden } from "next/navigation";
import { PartyPopper } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import EventsTable, { AddEventButton } from "@/features/communication/components/events-table";
import { getCommunicationOptions, getEvents } from "@/features/communication/data";
import { hasModule } from "@/lib/permissions";
import { pickFlag } from "@/lib/url-filters";

// Page shell: data is read inside <Suspense> (Cache Components)
export default function EventsPage({ searchParams }: PageProps<"/events">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading events…</p>}>
            <EventsContent searchParams={searchParams} />
        </Suspense>
    );
}

async function EventsContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const user = await getCurrentUser();
    if (!hasModule(user, "communication")) return <EmptyState icon={PartyPopper} title="Module not enabled" description="Communication isn't part of your company's subscription." />;
    if (!userCan(user, "events.view")) forbidden();

    const params = await searchParams;
    const [events, options] = await Promise.all([getEvents(), userCan(user, "events.create") ? getCommunicationOptions() : undefined]);

    return (
        <>
            <PageHeader title="Events" description="Community events, who is coming and how many places are left" actions={options && <AddEventButton options={options} defaultOpen={pickFlag(params.new)} />} />
            <EventsTable data={events} now={new Date().getTime()} />
        </>
    );
}
