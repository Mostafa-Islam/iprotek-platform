/**
 * File: app/(company)/announcements/[id]/page.tsx
 * URL: /announcements/<announcement id>
 * Purpose: One announcement for the office (announcements.view, Step 42): the text as residents see it, reach and read count, dates,
 *          audience, cover image; Publish / Archive / Edit / Delete draft. Outside the user's scope → 404 page.
 */
import { Suspense } from "react";
import { forbidden, notFound } from "next/navigation";
import { CalendarDays, Megaphone } from "lucide-react";
import Badge from "@/components/ui/badge";
import DetailHeader from "@/components/ui/detail-header";
import EmptyState from "@/components/ui/empty-state";
import FormattedDate from "@/components/ui/formatted-date";
import SectionCard, { InfoGrid, InfoItem } from "@/components/ui/section-card";
import { getCurrentUser, userCan } from "@/features/auth/data";
import AnnouncementActions from "@/features/communication/components/announcement-actions";
import CoverImage from "@/features/communication/components/cover-image";
import { AudienceCard } from "@/features/communication/components/parts";
import RichText from "@/features/communication/components/rich-text";
import { getAnnouncement, getCommunicationOptions } from "@/features/communication/data";
import { ANNOUNCEMENT_STATE_LABEL, ANNOUNCEMENT_STATE_TONE } from "@/features/communication/types";
import { formatDate } from "@/lib/format";
import { hasModule } from "@/lib/permissions";

// Page shell: the URL is read inside <Suspense> (Cache Components)
export default function AnnouncementPage({ params }: PageProps<"/announcements/[id]">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading announcement…</p>}>
            <AnnouncementDetail params={params} />
        </Suspense>
    );
}

async function AnnouncementDetail({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const user = await getCurrentUser();
    if (!hasModule(user, "communication")) return <EmptyState icon={Megaphone} title="Module not enabled" description="Communication isn't part of your company's subscription." />;
    if (!userCan(user, "announcements.view")) forbidden();

    const a = await getAnnouncement(id);
    if (!a) notFound();
    const can = { create: userCan(user, "announcements.create"), edit: userCan(user, "announcements.edit"), delete: userCan(user, "announcements.delete"), approve: userCan(user, "announcements.approve") };
    const canEdit = can.edit && a.state !== "ARCHIVED" && (a.state === "DRAFT" || can.approve); // same rule as the API
    const options = canEdit ? await getCommunicationOptions() : undefined;

    return (
        <>
            <DetailHeader
                backHref="/announcements"
                title={a.title}
                badges={
                    <>
                        <Badge tone={ANNOUNCEMENT_STATE_TONE[a.state]} dot>
                            {ANNOUNCEMENT_STATE_LABEL[a.state]}
                        </Badge>
                        {a.priority === "IMPORTANT" && <Badge tone="danger">Important</Badge>}
                        {a.pinned && <Badge tone="primary">Pinned</Badge>}
                    </>
                }
                actions={<AnnouncementActions announcement={a} can={can} options={options} detail />}
            />
            <div className="grid items-start gap-6 xl:grid-cols-[2fr_1fr]">
                <SectionCard icon={Megaphone} title="Text" description="As residents see it">
                    <RichText text={a.body} />
                </SectionCard>
                <div className="space-y-6">
                    <SectionCard icon={CalendarDays} title="Details">
                        <InfoGrid>
                            <InfoItem label="Read by" value={a.state === "DRAFT" ? "Not published yet" : `${a.readCount} residents`} />
                            <InfoItem label="In the audience now" value={`${a.reach} residents`} />
                            <InfoItem label="First day" value={formatDate(a.startsOn)} />
                            <InfoItem label="Last day" value={a.endsOn ? formatDate(a.endsOn) : "Until it is archived"} />
                            <InfoItem label="Written by" value={a.createdByName} />
                            {a.publishedAt && (
                                <InfoItem
                                    label="Published"
                                    value={
                                        <>
                                            <FormattedDate value={a.publishedAt} time /> by {a.publishedByName}
                                        </>
                                    }
                                />
                            )}
                            {a.archivedAt && (
                                <InfoItem
                                    label="Archived"
                                    value={
                                        <>
                                            <FormattedDate value={a.archivedAt} time /> by {a.archivedByName}
                                        </>
                                    }
                                />
                            )}
                        </InfoGrid>
                    </SectionCard>
                    <AudienceCard audience={a.audience} note="Checked live: residents who move in later see it too" />
                    <CoverImage kind="announcements" id={a.id} hasImage={a.hasImage} version={a.updatedAt} canEdit={canEdit} />
                </div>
            </div>
        </>
    );
}
