/**
 * File: app/(company)/my-events/page.tsx
 * URL: /my-events
 * Purpose: "My Events" for residents (Communication module, community.view, Step 42): the events they are invited to — coming up first,
 *          then the last 90 days — and their answer (community.edit). Cancelled ones stay, with the reason.
 */
import { Suspense } from "react";
import { forbidden } from "next/navigation";
import { PartyPopper } from "lucide-react";
import EmptyState from "@/components/ui/empty-state";
import PageHeader from "@/components/ui/page-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import MyEventCard from "@/features/communication/components/my-event-card";
import { getMyEvents } from "@/features/communication/data";
import type { MyEvent } from "@/features/communication/types";
import { hasModule } from "@/lib/permissions";
import { Tx } from "@/i18n/tx";

// Page shell: data is read inside <Suspense> (Cache Components)
export default function MyEventsPage() {
    return (
        <>
            <PageHeader title="My Events" description="Events of your community, and whether you are coming" />
            <Suspense fallback={<p className="text-ink-3"><Tx>Loading events…</Tx></p>}>
                <MyEventsContent />
            </Suspense>
        </>
    );
}

async function MyEventsContent() {
    const user = await getCurrentUser();
    if (!hasModule(user, "communication")) return <EmptyState icon={PartyPopper} title="Not available" description="Events aren't part of your building's services yet." />;
    if (!userCan(user, "community.view")) forbidden();
    const { resident, events } = await getMyEvents();
    if (!resident) return <EmptyState icon={PartyPopper} title="For residents" description="This page lists the events a resident is invited to. Office staff use the Events page." />;
    if (events.length === 0) return <EmptyState icon={PartyPopper} title="No events yet" description="Invitations to community events will show here." />;

    const now = new Date().getTime();
    const canAnswer = userCan(user, "community.edit");
    const isOver = (e: MyEvent) => new Date(e.endsAt).getTime() <= now;
    const section = (title: string, list: MyEvent[]) =>
        list.length > 0 && (
            <section className="mb-8">
                <h2 className="mb-3 text-h3 font-semibold text-ink"><Tx>{title}</Tx></h2>
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {list.map((e) => (
                        <MyEventCard key={e.id} event={e} canAnswer={canAnswer} />
                    ))}
                </div>
            </section>
        );
    return (
        <>
            {section("Coming up", events.filter((e) => !isOver(e)))}
            {section("Past", events.filter(isOver))}
        </>
    );
}
