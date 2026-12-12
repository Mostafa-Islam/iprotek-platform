/**
 * File: app/(company)/work-orders/[id]/page.tsx
 * URL: /work-orders/<work order id>
 * Purpose: Work-order detail — header (number, status, priority, "From PPM plan …", Edit + status buttons
 *          by status and permission), checklist (PPM) / details / location & asset / assignees / completion on
 *          the left, and the Activity timeline with a comment box on the right.
 *          Parts Used card (issue / return while open, labor + parts = total cost); the issuable parts load only
 *          when the user may edit this work order.
 *          Photos card (Step 29): Before / After / Other tabs + "From request" (the converted request's photos),
 *          upload / delete while open; the "after photo required" setting also disables Complete.
 *          Change history (audit log: edits with before → after, assignees, status, stock moves of its parts are on
 *          the part) below the parts — only with "audit-log.view" (the API's 403 would break the page otherwise).
 *          Tenant visit card (Step 35): the open visit + office actions (work-orders.edit), "Book a visit", the visit
 *          history — only for work orders in a unit; Start / Resume warn when the visit isn't confirmed.
 *          "From defect DEF-…" (Step 36, a DLP defect converted into this work order; "back-charge" = the contractor pays):
 *          a link for users with defects.view.
 *          Outside the user's data scope the API answers 404 → "not found" page.
 */
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ScrollText } from "lucide-react";
import Link from "next/link";
import Badge from "@/components/ui/badge";
import DetailHeader from "@/components/ui/detail-header";
import SectionCard from "@/components/ui/section-card";
import AuditLogTable from "@/features/audit-log/components/audit-log-table";
import { getEntityHistory } from "@/features/audit-log/data";
import { getCurrentUser, userCan } from "@/features/auth/data";
import WorkOrderVisitCard from "@/features/maintenance/appointments/components/work-order-visit-card";
import { getWorkOrderVisits } from "@/features/maintenance/appointments/data";
import { startWarning } from "@/features/maintenance/appointments/status";
import ActivityTimeline from "@/features/maintenance/work-orders/components/activity-timeline";
import EditWorkOrderButton from "@/features/maintenance/work-orders/components/edit-work-order-button";
import StatusActions from "@/features/maintenance/work-orders/components/status-actions";
import WorkOrderChecklist from "@/features/maintenance/work-orders/components/work-order-checklist";
import WorkOrderDetails from "@/features/maintenance/work-orders/components/work-order-details";
import WorkOrderParts from "@/features/maintenance/work-orders/components/work-order-parts";
import WorkOrderPhotos from "@/features/maintenance/work-orders/components/work-order-photos";
import { getWorkOrder, getWorkOrderFormOptions, getWorkOrderPartsOptions } from "@/features/maintenance/work-orders/data";
import { FINAL_STATUSES, OPEN_STATUSES } from "@/features/maintenance/work-orders/status";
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
    const tasks = workOrder.tasks ?? [];
    const openTasks = tasks.filter((t) => !t.done).length;
    // Parts move only while the work is not finished (same rule as the API)
    const partsEditable = can.edit && OPEN_STATUSES.includes(workOrder.status);
    const partsOptions = partsEditable ? await getWorkOrderPartsOptions(workOrder.id) : [];
    const lines = workOrder.parts ?? [];
    const photos = workOrder.photos ?? [];
    // Audit rows of this work order (only with audit-log.view)
    const auditRows = userCan(user, "audit-log.view") ? await getEntityHistory("work-order", workOrder.id) : undefined;
    // Tenant visits: only work orders in a unit can have them (the card hides itself for common areas)
    const visits = workOrder.unitId ? await getWorkOrderVisits(workOrder.id) : undefined;

    return (
        <>
            <DetailHeader
                backHref="/work-orders"
                title={workOrder.title}
                subtitle={`${workOrder.woNumber}${workOrder.categoryName ? ` • ${workOrder.categoryName}` : ""}${workOrder.request ? ` • From request ${workOrder.request.requestNumber}` : ""}${workOrder.ppmPlan ? ` • From PPM plan ${workOrder.ppmPlan.planNumber}` : ""}`}
                badges={
                    <>
                        <Badge tone={WO_STATUS_TONE[workOrder.status]} dot>
                            {WO_STATUS_LABEL[workOrder.status]}
                        </Badge>
                        {workOrder.priority && <Badge tone={WO_PRIORITY_TONE[workOrder.priority]}>{WO_PRIORITY_LABEL[workOrder.priority]} priority</Badge>}
                        {workOrder.overdue && <Badge tone="danger">Overdue</Badge>}
                        {workOrder.ppmPreviousOpen && <Badge tone="warning">Previous PPM still open</Badge>}
                        {/* Converted from a DLP defect (Step 36) */}
                        {workOrder.defect && (
                            <Badge tone={workOrder.defect.backCharge ? "danger" : "purple"}>
                                {userCan(user, "defects.view") ? (
                                    <Link href={`/defects/${workOrder.defect.id}`} className="hover:underline">
                                        From defect {workOrder.defect.defectNumber}
                                    </Link>
                                ) : (
                                    <>From defect {workOrder.defect.defectNumber}</>
                                )}
                                {workOrder.defect.backCharge && " · back-charge"}
                            </Badge>
                        )}
                    </>
                }
                actions={
                    options && (
                        <div className="flex flex-wrap items-center gap-2">
                            <StatusActions workOrderId={workOrder.id} woNumber={workOrder.woNumber} status={workOrder.status} settings={options.settings} can={can} openTasks={openTasks} partsToReturn={lines.filter((l) => l.returnable > 0).length} afterPhotos={photos.filter((p) => p.kind === "AFTER").length} visitWarning={startWarning(workOrder.visit)} />
                            {editable && <EditWorkOrderButton workOrder={workOrder} options={options} />}
                        </div>
                    )
                }
            />

            {/* ---------- Details (left) + timeline (right) ---------- */}
            <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
                <div className="space-y-6">
                    {/* Checklist first: it's what the technician works through */}
                    {tasks.length > 0 && <WorkOrderChecklist workOrderId={workOrder.id} tasks={tasks} editable={can.edit && OPEN_STATUSES.includes(workOrder.status)} />}
                    {visits && <WorkOrderVisitCard workOrderId={workOrder.id} visits={visits} canEdit={can.edit} />}
                    <WorkOrderDetails workOrder={workOrder} />
                    <WorkOrderPhotos
                        workOrderId={workOrder.id}
                        photos={photos}
                        request={workOrder.request?.photos ? { requestNumber: workOrder.request.requestNumber, photos: workOrder.request.photos } : undefined}
                        open={OPEN_STATUSES.includes(workOrder.status)}
                        canEdit={can.edit}
                        userId={user?.id ?? ""}
                        afterPhotoRequired={!!options?.settings.requireAfterPhotoOnComplete}
                    />
                    <WorkOrderParts
                        workOrderId={workOrder.id}
                        lines={lines}
                        partsOptions={partsOptions}
                        editable={partsEditable}
                        laborCost={workOrder.laborCost}
                        partsCost={workOrder.partsCost}
                        totalCost={workOrder.totalCost}
                    />
                    {auditRows && (
                        <SectionCard icon={ScrollText} title="Change history" description="Audit log: who changed this work order, with before → after">
                            <AuditLogTable data={auditRows} compact />
                        </SectionCard>
                    )}
                </div>
                <ActivityTimeline workOrderId={workOrder.id} activity={workOrder.activity ?? []} />
            </div>
        </>
    );
}
