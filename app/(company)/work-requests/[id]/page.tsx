/**
 * File: app/(company)/work-requests/[id]/page.tsx
 * URL: /work-requests/<request id>
 * Purpose: Work-request detail — header (number, status, priority) with the right buttons:
 *          requester on their own Submitted request → Edit / Withdraw; reviewer on an open request →
 *          Convert to Work Order / Approve / Reject. Body: request details, photos, and the linked work
 *          order (read-only for the requester). Step 36: "Convert to Defect" when the place is under a contractor's DLP
 *          (reviewers with defects.create), and the DLP defect it became (read-only card for the requester).
 *          Outside the user's scope → 404 page.
 */
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Camera } from "lucide-react";
import Badge from "@/components/ui/badge";
import DetailHeader from "@/components/ui/detail-header";
import SectionCard from "@/components/ui/section-card";
import { getCurrentUser, userCan } from "@/features/auth/data";
import LinkedDefectCard from "@/features/maintenance/defects/components/linked-defect-card";
import { getDefectFormOptions } from "@/features/maintenance/defects/data";
import LinkedWorkOrderCard from "@/features/maintenance/work-requests/components/linked-work-order-card";
import PhotoGallery from "@/features/maintenance/work-requests/components/photo-gallery";
import RequestDetails from "@/features/maintenance/work-requests/components/request-details";
import RequesterActions from "@/features/maintenance/work-requests/components/requester-actions";
import ReviewActions from "@/features/maintenance/work-requests/components/review-actions";
import { getWorkRequest, getWorkRequestFormOptions } from "@/features/maintenance/work-requests/data";
import { OPEN_REQUEST_STATUSES } from "@/features/maintenance/work-requests/status";
import { WR_SOURCE_LABEL, WR_STATUS_LABEL, WR_STATUS_TONE } from "@/features/maintenance/work-requests/tones";
import { MAX_PHOTOS } from "@/features/maintenance/work-requests/types";
import { getWorkOrderFormOptions } from "@/features/maintenance/work-orders/data";
import { WO_PRIORITY_LABEL, WO_PRIORITY_TONE } from "@/features/maintenance/work-orders/tones";
import { Tx } from "@/i18n/tx";

// Page shell: the URL "id" is read inside <Suspense> (Cache Components)
export default function WorkRequestDetailPage({ params }: PageProps<"/work-requests/[id]">) {
    return (
        <Suspense fallback={<p className="text-ink-3"><Tx>Loading request…</Tx></p>}>
            <WorkRequestDetail params={params} />
        </Suspense>
    );
}

async function WorkRequestDetail({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const [request, user] = await Promise.all([getWorkRequest(id), getCurrentUser()]);
    if (!request) notFound();

    // Who may do what here
    const mine = !!user && request.requestedById === user.id;
    const editable = mine && request.status === "SUBMITTED" && userCan(user, "work-requests.create");
    const can = {
        view: true,
        create: userCan(user, "work-requests.create"),
        approve: userCan(user, "work-requests.approve"),
        convert: userCan(user, "work-requests.approve") && userCan(user, "work-orders.create"),
        toDefect: userCan(user, "work-requests.approve") && userCan(user, "defects.create"),
    };
    const reviewable = can.approve && OPEN_REQUEST_STATUSES.includes(request.status);

    // Form lists only when a form can open
    const [requestOptions, workOrderOptions, defectOptions] = await Promise.all([
        editable ? getWorkRequestFormOptions() : undefined,
        reviewable && can.convert ? getWorkOrderFormOptions() : undefined,
        reviewable && can.toDefect && request.dlp?.eligible ? getDefectFormOptions() : undefined,
    ]);

    return (
        <>
            <DetailHeader
                backHref="/work-requests"
                title={request.title}
                subtitle={`${request.requestNumber} • ${request.requesterName}`}
                badges={
                    <>
                        <Badge tone={WR_STATUS_TONE[request.status]} dot>
                            {WR_STATUS_LABEL[request.status]}
                        </Badge>
                        {request.priority && <Badge tone={WO_PRIORITY_TONE[request.priority]}>{WO_PRIORITY_LABEL[request.priority]} priority</Badge>}
                        {request.kind === "ENQUIRY" && <Badge tone="indigo">Question</Badge>}
                        {!mine && WR_SOURCE_LABEL[request.source] && <Badge tone="teal">{WR_SOURCE_LABEL[request.source]}</Badge>}
                    </>
                }
                actions={
                    <div className="flex flex-wrap items-center gap-2">
                        {reviewable && <ReviewActions request={request} can={can} workOrderOptions={workOrderOptions} defectCategories={defectOptions?.categories} />}
                        {editable && <RequesterActions request={request} options={requestOptions} />}
                    </div>
                }
            />

            {/* ---------- Details (left) + photos / work order (right) ---------- */}
            <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
                <RequestDetails request={request} linkPlaces={userCan(user, "buildings.view")} />
                <div className="space-y-6">
                    {request.workOrder && <LinkedWorkOrderCard workOrder={request.workOrder} canOpen={userCan(user, "work-orders.view")} />}
                    {request.defect && <LinkedDefectCard defect={request.defect} canOpen={userCan(user, "defects.view")} />}
                    <SectionCard icon={Camera} title={`Photos (${request.photos?.length ?? 0}/${MAX_PHOTOS})`} description={editable ? "Add more with Edit" : undefined}>
                        <PhotoGallery requestId={request.id} photos={request.photos ?? []} canRemove={editable} />
                    </SectionCard>
                </div>
            </div>
        </>
    );
}
