/**
 * File: app/(company)/defects/[id]/page.tsx
 * URL: /defects/<defect id>
 * Purpose: Defect detail (Step 36) — header (number, status, severity, overdue, back-charge) with the buttons of its status
 *          and the user's permissions (Assess, Send, Record Inspection, Mark Rectified, Verify & Close, Reopen, Convert,
 *          ⋯ Edit / Cancel / Delete, Print notice). Left: details, DLP eligibility (rule vs decision, override reason),
 *          contractor, joint inspections, photos (+ "From request"), change history (audit-log.view only — the API's 403
 *          would break the page otherwise). Right: the timeline with comments.
 *          The browser's print (Print notice) gives the contractor a defect notice ("Save as PDF").
 *          Outside the user's data scope the API answers 404 → "not found" page.
 */
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ScrollText } from "lucide-react";
import Badge from "@/components/ui/badge";
import DetailHeader from "@/components/ui/detail-header";
import SectionCard from "@/components/ui/section-card";
import AuditLogTable from "@/features/audit-log/components/audit-log-table";
import { getEntityHistory } from "@/features/audit-log/data";
import { getCurrentUser, getTimeZone, userCan } from "@/features/auth/data";
import DefectActions from "@/features/maintenance/defects/components/defect-actions";
import { ContractorCard, DefectDetailsCard, EligibilityCard, InspectionsCard } from "@/features/maintenance/defects/components/defect-info";
import DefectPhotos from "@/features/maintenance/defects/components/defect-photos";
import DefectTimeline from "@/features/maintenance/defects/components/defect-timeline";
import { getDefect, getDefectFormOptions } from "@/features/maintenance/defects/data";
import { addDaysIso, ASSESSMENT_STATUSES, canMoveDefect, FINAL_DEFECT_STATUSES, todayIn } from "@/features/maintenance/defects/status";
import { DEFECT_STATUS_LABEL, DEFECT_STATUS_TONE, SEVERITY_LABEL, SEVERITY_TONE } from "@/features/maintenance/defects/tones";
import { getWorkOrderFormOptions } from "@/features/maintenance/work-orders/data";

// Page shell: the URL "id" is read inside <Suspense> (Cache Components)
export default function DefectDetailPage({ params }: PageProps<"/defects/[id]">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading defect…</p>}>
            <DefectDetail params={params} />
        </Suspense>
    );
}

async function DefectDetail({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const [defect, user, tz] = await Promise.all([getDefect(id), getCurrentUser(), getTimeZone()]);
    if (!defect) notFound();

    // Who may do what here (the API checks again)
    const can = {
        create: userCan(user, "defects.create"),
        edit: userCan(user, "defects.edit"),
        approve: userCan(user, "defects.approve"),
        delete: userCan(user, "defects.delete"),
        convert: userCan(user, "defects.approve") && userCan(user, "work-orders.create"),
    };

    // Form lists only when a form can open; form-options need defects.create (its 403 would break the page)
    const today = todayIn(tz);
    const editable = can.edit && can.create && ASSESSMENT_STATUSES.includes(defect.status);
    const [defectOptions, workOrderOptions, auditRows] = await Promise.all([
        // Edit form, and the severity's days for Send (ELIGIBLE) / Reopen (RECTIFIED)
        can.create && (editable || defect.status === "ELIGIBLE" || defect.status === "RECTIFIED") ? getDefectFormOptions() : undefined,
        can.convert && canMoveDefect(defect.status, "CONVERTED") ? getWorkOrderFormOptions() : undefined,
        userCan(user, "audit-log.view") ? getEntityHistory("defect", defect.id) : undefined,
    ]);
    // Default fix-by date: today + the severity's days (setting "defects"; 14 days when the lists aren't loaded)
    const defaultTarget = addDaysIso(today, defectOptions?.targetDays[defect.severity] ?? 14);

    return (
        <>
            <DetailHeader
                backHref="/defects"
                title={defect.title}
                subtitle={`${defect.defectNumber} • ${defect.buildingName}${defect.unitNumber ? ` / ${defect.unitNumber}` : ""} • found by ${defect.reporterName}`}
                badges={
                    <>
                        <Badge tone={DEFECT_STATUS_TONE[defect.status]} dot>
                            {DEFECT_STATUS_LABEL[defect.status]}
                        </Badge>
                        <Badge tone={SEVERITY_TONE[defect.severity]}>{SEVERITY_LABEL[defect.severity]}</Badge>
                        {defect.overdue && <Badge tone="danger">Overdue</Badge>}
                        {defect.eligibilityOverridden && <Badge tone="warning">Override</Badge>}
                        {defect.backCharge && <Badge tone="danger">Back-charge</Badge>}
                    </>
                }
                actions={<DefectActions defect={defect} can={can} today={today} defaultTarget={defaultTarget} defectOptions={editable ? defectOptions : undefined} workOrderOptions={workOrderOptions} />}
            />

            {/* ---------- Details (left) + timeline (right) ---------- */}
            <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
                <div className="space-y-6">
                    <DefectDetailsCard
                        defect={defect}
                        links={{ requests: userCan(user, "work-requests.view"), workOrders: userCan(user, "work-orders.view"), places: userCan(user, "buildings.view") }}
                    />
                    <EligibilityCard defect={defect} canSeePeriods={userCan(user, "dlp-periods.view")} />
                    <ContractorCard defect={defect} />
                    <InspectionsCard defect={defect} />
                    <DefectPhotos
                        defectId={defect.id}
                        photos={defect.photos}
                        request={defect.request && defect.requestPhotos.length ? { requestNumber: defect.request.requestNumber, photos: defect.requestPhotos } : undefined}
                        editable={can.edit && !FINAL_DEFECT_STATUSES.includes(defect.status)}
                    />
                    {auditRows && (
                        <SectionCard icon={ScrollText} title="Change history" description="Audit log: who changed this defect, with before → after">
                            <AuditLogTable data={auditRows} compact />
                        </SectionCard>
                    )}
                </div>
                <DefectTimeline defectId={defect.id} activity={defect.activity} />
            </div>
        </>
    );
}
