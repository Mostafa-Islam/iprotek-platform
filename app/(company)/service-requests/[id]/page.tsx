/**
 * File: app/(company)/service-requests/[id]/page.tsx
 * URL: /service-requests/<request id>
 * Purpose: One service request (Step 43, service-requests.view): the steps the user may do, what was ordered, who does it, the price, the
 *          photos of the finished work, office notes, the resident's rating and the timeline. Outside the scope → 404 page.
 */
import { Suspense } from "react";
import { forbidden, notFound } from "next/navigation";
import { Camera, ConciergeBell, History, NotebookPen, Star } from "lucide-react";
import Badge from "@/components/ui/badge";
import DetailHeader from "@/components/ui/detail-header";
import FormattedDate from "@/components/ui/formatted-date";
import SectionCard, { InfoGrid, InfoItem } from "@/components/ui/section-card";
import { Stars } from "@/components/ui/star-rating";
import { getCurrentUser, getTimeZone, userCan } from "@/features/auth/data";
import RequestActions from "@/features/services/components/request-actions";
import { OfficeNotes, RequestPhotos } from "@/features/services/components/request-side";
import { getRequestFormOptions, getServiceRequest } from "@/features/services/data";
import { CATEGORY_LABEL, EVENT_LABEL, priceText, REQUEST_STATUS_LABEL, REQUEST_STATUS_TONE, visitText } from "@/features/services/tones";

// Page shell: the URL "id" is read inside <Suspense> (Cache Components)
export default function ServiceRequestPage({ params }: PageProps<"/service-requests/[id]">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading request…</p>}>
            <RequestDetail params={params} />
        </Suspense>
    );
}

async function RequestDetail({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const [user, tz] = await Promise.all([getCurrentUser(), getTimeZone()]);
    if (!userCan(user, "service-requests.view")) forbidden();
    const request = await getServiceRequest(id);
    if (!request) notFound();
    const can = { create: false, edit: userCan(user, "service-requests.edit"), approve: userCan(user, "service-requests.approve") };
    const options = await getRequestFormOptions();

    return (
        <>
            <DetailHeader
                backHref="/service-requests"
                title={`${request.serviceName} — ${visitText(request.startsAt, request.endsAt, tz)}`}
                subtitle={`${request.code} • ${request.residentName} · ${request.unitNumber}`}
                badges={
                    <>
                        <Badge tone={REQUEST_STATUS_TONE[request.status]} dot>
                            {REQUEST_STATUS_LABEL[request.status]}
                        </Badge>
                        {request.charged && <Badge tone="success">Charged</Badge>}
                    </>
                }
                actions={<RequestActions request={request} can={can} options={options} variant="buttons" />}
            />

            <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
                <div className="space-y-6">
                    {/* ---------- The request ---------- */}
                    <SectionCard icon={ConciergeBell} title="Request">
                        <InfoGrid>
                            <InfoItem label="Service" value={`${request.serviceName} (${CATEGORY_LABEL[request.category]})`} />
                            <InfoItem label="When" value={visitText(request.startsAt, request.endsAt, tz)} />
                            <InfoItem label="Resident" value={request.residentName} />
                            <InfoItem label="Unit" value={`${request.unitNumber} · ${request.buildingName}`} />
                            {request.carPlate && <InfoItem label="Car" value={`${request.carPlate} at ${request.parkingSpot}`} />}
                            <InfoItem label="Assigned to" value={request.assigneeName ?? "Nobody yet"} />
                            <InfoItem label="Price" value={priceText(request.price)} />
                            {request.price !== null && <InfoItem label="Charged" value={request.charged ? <>Yes · {request.chargedByName} · {request.chargedAt && <FormattedDate value={request.chargedAt} />}</> : "Not yet"} />}
                            <InfoItem label="Ordered" value={<>{request.createdByName} ({request.source === "OFFICE" ? "office" : "resident"}) · <FormattedDate value={request.createdAt} time /></>} />
                            {request.decidedByName && <InfoItem label="Decided" value={<>{request.decidedByName}{request.decidedAt && <> · <FormattedDate value={request.decidedAt} time /></>}</>} />}
                        </InfoGrid>
                        {[
                            { label: "Resident's note", text: request.notes },
                            { label: "Reason", text: request.reason },
                            { label: "Done", text: request.doneNotes },
                        ].map((n) => n.text && <p key={n.label} className="mt-4 rounded-control bg-bg px-4 py-3 text-small text-ink">{n.label}: {n.text}</p>)}
                    </SectionCard>

                    <SectionCard icon={Camera} title="Photos of the work" description="Can be added once the work has started">
                        <RequestPhotos request={request} canEdit={can.edit} />
                    </SectionCard>

                    <SectionCard icon={NotebookPen} title="Office notes" description="Never shown to residents">
                        <OfficeNotes key={request.officeNotes ?? ""} id={request.id} notes={request.officeNotes ?? ""} canEdit={can.edit} />
                    </SectionCard>
                </div>

                <div className="space-y-6">
                    {request.rating && (
                        <SectionCard icon={Star} title="The resident's rating">
                            <Stars value={request.rating.stars} />
                            {request.rating.comment && <p className="mt-2 text-small text-ink">{request.rating.comment}</p>}
                        </SectionCard>
                    )}

                    {/* ---------- Timeline ---------- */}
                    <SectionCard icon={History} title="Timeline">
                        <ol className="space-y-4">
                            {request.events.map((e) => (
                                <li key={e.id} className="border-s-2 border-border ps-4">
                                    <p className="font-medium text-ink">
                                        {EVENT_LABEL[e.type] ?? e.type}
                                        {e.type === "ASSIGNED" && ` ${e.note}`}
                                    </p>
                                    <p className="text-caption text-ink-3">
                                        {e.actorName}
                                        {e.actorType === "RESIDENT" && " (resident)"} · <FormattedDate value={e.at} time />
                                    </p>
                                    {e.note && e.type !== "ASSIGNED" && <p className="mt-1 text-small text-ink-2">{e.note}</p>}
                                </li>
                            ))}
                        </ol>
                    </SectionCard>
                </div>
            </div>
        </>
    );
}
