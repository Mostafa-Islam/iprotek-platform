/**
 * File: app/(company)/work-orders/[id]/page.tsx
 * URL: /work-orders/<work order id>
 * Purpose: Work-order detail — header (number, status, priority, Edit + status buttons by status and
 *          permission), details / location & asset / assignees / completion on the left, and the
 *          Activity timeline with a comment box on the right.
 *          Outside the user's data scope the API answers 404 → "not found" page.
 */
import { Suspense } from "react";
import { notFound } from "next/navigation";
import Badge from "@/components/ui/badge";
import DetailHeader from "@/components/ui/detail-header";
import { getCurrentUser, userCan } from "@/features/auth/data";
import ActivityTimeline from "@/features/maintenance/work-orders/components/activity-timeline";
import EditWorkOrderButton from "@/features/maintenance/work-orders/components/edit-work-order-button";
import StatusActions from "@/features/maintenance/work-orders/components/status-actions";
import WorkOrderDetails from "@/features/maintenance/work-orders/components/work-order-details";
import { getWorkOrder, getWorkOrderFormOptions } from "@/features/maintenance/work-orders/data";
import { FINAL_STATUSES } from "@/features/maintenance/work-orders/status";
import { WO_PRIORITY_LABEL, WO_PRIORITY_TONE, WO_STATUS_LABEL, WO_STATUS_TONE } from "@/features/maintenance/work-orders/tones";

// Page shell: the URL "id" is read inside <Suspense> (Cache Components)
export default function WorkOrderDetailPage({ params }: PageProps<"/work-orders/[id]">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading work order…</p>}>
            <WorkOrderDetail params={params} />
        </Suspense>
    );
}

async function WorkOrderDetail({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const [workOrder, user] = await Promise.all([getWorkOrder(id), getCurrentUser()]);
    if (!workOrder) notFound();

    const can = {
        create: userCan(user, "work-orders.create"),
        edit: userCan(user, "work-orders.edit"),
        delete: userCan(user, "work-orders.delete"),
        approve: userCan(user, "work-orders.approve"),
    };
    // Settings (status dialog) + lists (Edit form) — scoped by the API
    const options = await getWorkOrderFormOptions();
    const editable = can.edit && !FINAL_STATUSES.includes(workOrder.status);

    return (
        <>
            <DetailHeader
                backHref="/work-orders"
                title={workOrder.title}
                subtitle={`${workOrder.woNumber}${workOrder.categoryName ? ` • ${workOrder.categoryName}` : ""}${workOrder.request ? ` • From request ${workOrder.request.requestNumber}` : ""}`}
                badges={
                    <>
                        <Badge tone={WO_STATUS_TONE[workOrder.status]} dot>
                            {WO_STATUS_LABEL[workOrder.status]}
                        </Badge>
                        {workOrder.priority && <Badge tone={WO_PRIORITY_TONE[workOrder.priority]}>{WO_PRIORITY_LABEL[workOrder.priority]} priority</Badge>}
                        {workOrder.overdue && <Badge tone="danger">Overdue</Badge>}
                    </>
                }
                actions={
                    options && (
                        <div className="flex flex-wrap items-center gap-2">
                            <StatusActions workOrderId={workOrder.id} woNumber={workOrder.woNumber} status={workOrder.status} settings={options.settings} can={can} />
                            {editable && <EditWorkOrderButton workOrder={workOrder} options={options} />}
                        </div>
                    )
                }
            />

            {/* ---------- Details (left) + timeline (right) ---------- */}
            <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
                <WorkOrderDetails workOrder={workOrder} />
                <ActivityTimeline workOrderId={workOrder.id} activity={workOrder.activity ?? []} />
            </div>
        </>
    );
}
