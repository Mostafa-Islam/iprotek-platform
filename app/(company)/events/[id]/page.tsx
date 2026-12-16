/**
 * File: app/(company)/events/[id]/page.tsx
 * URL: /events/<event id>
 * Purpose: One event for the office (events.view, Step 42): text, when / where, places, audience, cover image, the attendee list with
 *          Excel (events.export); Publish / Cancel event / Edit / Delete draft. Outside the user's scope → 404 page.
 */
import { Suspense } from "react";
import { forbidden, notFound } from "next/navigation";
import { CalendarDays, PartyPopper } from "lucide-react";
import Badge from "@/components/ui/badge";
import DetailHeader from "@/components/ui/detail-header";
import EmptyState from "@/components/ui/empty-state";
import FormattedDate from "@/components/ui/formatted-date";
import SectionCard, { InfoGrid, InfoItem } from "@/components/ui/section-card";
import { getCurrentUser, userCan } from "@/features/auth/data";
import CoverImage from "@/features/communication/components/cover-image";
import EventActions from "@/features/communication/components/event-actions";
import { AttendeesTable } from "@/features/communication/components/events-table";
import { AudienceCard } from "@/features/communication/components/parts";
import RichText from "@/features/communication/components/rich-text";
import { getCommunicationOptions, getEvent } from "@/features/communication/data";
import { EVENT_STATE_LABEL, EVENT_STATE_TONE, eventState } from "@/features/communication/types";
import { hasModule } from "@/lib/permissions";

// Page shell: the URL is read inside <Suspense> (Cache Components)
export default function EventPage({ params }: PageProps<"/events/[id]">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading event…</p>}>
            <EventDetail params={params} />
        </Suspense>
    );
}

async function EventDetail({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const user = await getCurrentUser();
    if (!hasModule(user, "communication")) return <EmptyState icon={PartyPopper} title="Module not enabled" description="Communication isn't part of your company's subscription." />;
    if (!userCan(user, "events.view")) forbidden();

    const e = await getEvent(id);
    if (!e) notFound();
    const can = { create: userCan(user, "events.create"), edit: userCan(user, "events.edit"), delete: userCan(user, "events.delete"), approve: userCan(user, "events.approve"), export: userCan(user, "events.export") };
    const state = eventState(e, new Date().getTime());
    const canEdit = can.edit && (state === "DRAFT" || (state === "PUBLISHED" && can.approve)); // same rule as the API
    const options = canEdit ? await getCommunicationOptions() : undefined;

    return (
        <>
            <DetailHeader
                backHref="/events"
                title={e.title}
                badges={
                    <Badge tone={EVENT_STATE_TONE[state]} dot>
                        {EVENT_STATE_LABEL[state]}
                    </Badge>
                }
                actions={<EventActions event={e} state={state} can={can} options={options} />}
            />
            {e.status === "CANCELLED" && (
                <p className="mb-6 rounded-control border border-danger-line bg-danger-soft px-4 py-3 text-small text-danger-ink">
                    Cancelled by {e.cancelledByName}
                    {e.cancelledAt && (
                        <>
                            {" "}
                            on <FormattedDate value={e.cancelledAt} time />
                        </>
                    )}
                    : {e.cancelReason}
                </p>
            )}

            <div className="grid items-start gap-6 xl:grid-cols-[2fr_1fr]">
                <div className="space-y-6">
                    <SectionCard icon={PartyPopper} title="Description" description="As residents see it">
                        <RichText text={e.description} />
                    </SectionCard>
                    {e.rsvpEnabled && (
                        <section>
                            <h2 className="mb-3 text-h3 font-semibold text-ink">Answers ({e.attendees.length})</h2>
                            <AttendeesTable data={e.attendees} />
                        </section>
                    )}
                </div>
                <div className="space-y-6">
                    <SectionCard icon={CalendarDays} title="Details">
                        <InfoGrid>
                            <InfoItem label="Starts" value={<FormattedDate value={e.startsAt} time />} />
                            <InfoItem label="Ends" value={<FormattedDate value={e.endsAt} time />} />
                            <InfoItem label="Place" value={e.placeText} />
                            <InfoItem label="Invited now" value={`${e.reach} residents`} />
                            {e.rsvpEnabled ? (
                                <>
                                    <InfoItem label="Places taken" value={`${e.places}${e.capacity === null ? " (no limit)" : ` of ${e.capacity}`}`} />
                                    <InfoItem label="Going / not going" value={`${e.going} / ${e.notGoing} residents`} />
                                    <InfoItem label="Answer before" value={e.rsvpDeadline ? <FormattedDate value={e.rsvpDeadline} time /> : "The start"} />
                                </>
                            ) : (
                                <InfoItem label="Answers" value="Not asked" />
                            )}
                            <InfoItem label="Written by" value={e.createdByName} />
                        </InfoGrid>
                    </SectionCard>
                    <AudienceCard audience={e.audience} note="Checked live: residents who move in later see it too" />
                    <CoverImage kind="events" id={e.id} hasImage={e.hasImage} version={e.updatedAt} canEdit={canEdit} />
                </div>
            </div>
        </>
    );
}
