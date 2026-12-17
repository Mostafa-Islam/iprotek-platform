/**
 * File: app/(company)/inspections/[id]/page.tsx
 * URL: /inspections/<form id>
 * Purpose: One move-in / move-out form (Step 43, inspections.view). Open and not signed yet → the editor (inspections.edit); otherwise the
 *          read-only view, where the second person can still sign and damages of a closed form are used. Outside the scope → 404 page.
 */
import { Suspense } from "react";
import Link from "next/link";
import { forbidden, notFound } from "next/navigation";
import Badge from "@/components/ui/badge";
import DetailHeader from "@/components/ui/detail-header";
import { getCurrentUser, getTimeZone, userCan } from "@/features/auth/data";
import { InspectionHeaderButtons } from "@/features/services/components/inspection-buttons";
import InspectionEditor from "@/features/services/components/inspection-editor";
import InspectionView from "@/features/services/components/inspection-view";
import { getInspection } from "@/features/services/data";
import { INSPECTION_STATUS_LABEL, INSPECTION_STATUS_TONE, KIND_LABEL } from "@/features/services/tones";
import { formatDate, todayKey } from "@/lib/format";

// Page shell: the URL "id" is read inside <Suspense> (Cache Components)
export default function InspectionPage({ params }: PageProps<"/inspections/[id]">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading form…</p>}>
            <InspectionDetail params={params} />
        </Suspense>
    );
}

async function InspectionDetail({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const [user, tz] = await Promise.all([getCurrentUser(), getTimeZone()]);
    if (!userCan(user, "inspections.view")) forbidden();
    const form = await getInspection(id);
    if (!form) notFound();

    const canEdit = userCan(user, "inspections.edit");
    const editor = canEdit && !form.editProblem;
    const staffName = user?.name ?? "";
    const moved = form.kind === "MOVE_IN" ? `moved in ${formatDate(form.movedInOn)}` : form.movedOutOn ? `moved out ${formatDate(form.movedOutOn)}` : "has not moved out yet";

    return (
        <>
            <DetailHeader
                backHref="/inspections"
                title={`${KIND_LABEL[form.kind]} form — ${form.unitNumber}`}
                subtitle={`${form.code} • ${form.buildingName} · ${form.residentName}, ${moved}`}
                badges={
                    <Badge tone={INSPECTION_STATUS_TONE[form.status]} dot>
                        {INSPECTION_STATUS_LABEL[form.status]}
                    </Badge>
                }
                actions={<InspectionHeaderButtons form={form} canApprove={userCan(user, "inspections.approve")} />}
            />

            {/* ---------- Notes about this form ---------- */}
            {form.editProblem && form.status === "OPEN" && <p className="mb-6 rounded-control border border-warning-line bg-warning-soft px-4 py-3 text-small font-medium text-warning-ink">Waiting for the second signature. {form.editProblem}.</p>}
            {form.cancelReason && <p className="mb-6 rounded-control bg-surface px-4 py-3 text-small text-ink">Cancelled: {form.cancelReason}</p>}
            {form.kind === "MOVE_OUT" && (
                <p className="mb-6 text-small text-ink-2">
                    {form.moveIn ? (
                        <>
                            Compared with{" "}
                            <Link href={`/inspections/${form.moveIn.id}`} className="font-medium text-primary-600 hover:underline">
                                {form.moveIn.code}
                            </Link>
                            {form.moveIn.status === "OPEN" && " — the move-in form was never signed"}
                        </>
                    ) : (
                        "There is no move-in form of this resident to compare with."
                    )}
                </p>
            )}

            {editor ? (
                // New lines get their ids with a save → a fresh editor, so their photos can be added
                <InspectionEditor key={form.items.map((i) => i.id).join()} form={form} today={todayKey(tz)} staffName={staffName} />
            ) : (
                <InspectionView form={form} canEdit={canEdit} staffName={staffName} />
            )}
        </>
    );
}
