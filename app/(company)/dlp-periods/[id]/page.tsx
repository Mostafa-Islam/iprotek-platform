/**
 * File: app/(company)/dlp-periods/[id]/page.tsx
 * URL: /dlp-periods/<period id>
 * Purpose: One DLP period (Step 36): header (code, state, days left) with ⋯ Edit / Defects / Close / Activate / Delete,
 *          the period (building + coverage, contractor, contract reference, handover → end, retention, notes, closed by) and
 *          its defects (inside the user's defect scope) with status, severity and fix-by date (overdue in red).
 *          Outside the user's scope → 404 page.
 */
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Bug, ShieldCheck } from "lucide-react";
import Badge from "@/components/ui/badge";
import DetailHeader from "@/components/ui/detail-header";
import FormattedDate from "@/components/ui/formatted-date";
import SectionCard, { InfoGrid, InfoItem } from "@/components/ui/section-card";
import { getCurrentUser, userCan } from "@/features/auth/data";
import DlpPeriodRowActions from "@/features/maintenance/dlp-periods/components/dlp-period-row-actions";
import { getDlpPeriod, getDlpPeriodFormOptions } from "@/features/maintenance/dlp-periods/data";
import { coverageText, daysLeftText, DLP_STATE_LABEL, DLP_STATE_TONE } from "@/features/maintenance/dlp-periods/tones";
import { DEFECT_STATUS_LABEL, DEFECT_STATUS_TONE, SEVERITY_LABEL, SEVERITY_TONE } from "@/features/maintenance/defects/tones";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

// Page shell: the URL "id" is read inside <Suspense> (Cache Components)
export default function DlpPeriodPage({ params }: PageProps<"/dlp-periods/[id]">) {
    return (
        <Suspense fallback={<p className="text-ink-3">Loading DLP period…</p>}>
            <DlpPeriodDetail params={params} />
        </Suspense>
    );
}

async function DlpPeriodDetail({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const [period, user] = await Promise.all([getDlpPeriod(id), getCurrentUser()]);
    if (!period) notFound();

    const can = { create: userCan(user, "dlp-periods.create"), edit: userCan(user, "dlp-periods.edit"), delete: userCan(user, "dlp-periods.delete") };
    const options = can.edit && period.status === "ACTIVE" ? await getDlpPeriodFormOptions() : undefined;
    const showDefects = userCan(user, "defects.view");

    return (
        <>
            <DetailHeader
                backHref="/dlp-periods"
                title={`${period.buildingName} — ${period.vendorName}`}
                subtitle={`${period.code} • ${coverageText(period)}`}
                badges={
                    <>
                        <Badge tone={DLP_STATE_TONE[period.dlpState]} dot>
                            {DLP_STATE_LABEL[period.dlpState]}
                        </Badge>
                        {daysLeftText(period) && <Badge tone={period.dlpAlert ? "warning" : "neutral"}>{daysLeftText(period)}</Badge>}
                    </>
                }
                actions={<DlpPeriodRowActions period={period} options={options} can={can} showDefects={showDefects} afterDelete="/dlp-periods" />}
            />

            <div className="grid gap-6 xl:grid-cols-[420px_minmax(0,1fr)]">
                {/* ---------- The period ---------- */}
                <SectionCard icon={ShieldCheck} title="Defect Liability Period" description={period.contractRef ?? "No contract reference"}>
                    <InfoGrid>
                        <InfoItem label="Building" value={`${period.buildingCode} — ${period.buildingName}`} />
                        <InfoItem label="Covers" value={coverageText(period)} />
                        <InfoItem label="Contractor" value={`${period.vendorName} (${period.vendorCode})`} />
                        <InfoItem label="Handover" value={<FormattedDate value={period.handoverDate} />} />
                        <InfoItem label="DLP ends" value={<FormattedDate value={period.endDate} />} />
                        <InfoItem label="Retention" value={period.retentionAmount !== null ? formatMoney(period.retentionAmount) : undefined} />
                        {period.closedAt && <InfoItem label="Closed" value={<>{period.closedByName} · <FormattedDate value={period.closedAt} time /></>} />}
                    </InfoGrid>
                    {!period.wholeBuilding && period.units.length > 0 && <p className="mt-4 text-caption text-ink-3">Units: {period.units.map((u) => u.number).join(", ")}</p>}
                    {[
                        ["Retention notes", period.retentionNotes],
                        ["Notes", period.notes],
                        ["Close note", period.closeNote],
                    ].map(([label, text]) =>
                        text ? (
                            <div key={label} className="mt-4 rounded-control bg-bg px-4 py-3">
                                <p className="text-caption font-semibold text-ink-2">{label}</p>
                                <p className="whitespace-pre-line text-small text-ink">{text}</p>
                            </div>
                        ) : null
                    )}
                </SectionCard>

                {/* ---------- Its defects ---------- */}
                <SectionCard icon={Bug} title={`Defects (${period.defects.length})`} description={`${period.openDefects} open — claimed under this period`}>
                    {period.defects.length === 0 ? (
                        <p className="text-small text-ink-3">No defects claimed under this period yet.</p>
                    ) : (
                        <ul className="divide-y divide-border">
                            {period.defects.map((d) => (
                                <li key={d.id} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
                                    {showDefects ? (
                                        <Link href={`/defects/${d.id}`} className="font-mono font-semibold text-primary-600 hover:underline">
                                            {d.defectNumber}
                                        </Link>
                                    ) : (
                                        <span className="font-mono font-semibold">{d.defectNumber}</span>
                                    )}
                                    <span className="min-w-40 flex-1 truncate text-ink">
                                        {d.title}
                                        {d.unitNumber && <span className="text-caption text-ink-3"> · {d.unitNumber}</span>}
                                    </span>
                                    <Badge tone={SEVERITY_TONE[d.severity]}>{SEVERITY_LABEL[d.severity]}</Badge>
                                    <Badge tone={DEFECT_STATUS_TONE[d.status]} dot>
                                        {DEFECT_STATUS_LABEL[d.status]}
                                    </Badge>
                                    {d.targetDate && (
                                        <span className={cn("text-caption", d.overdue ? "font-semibold text-danger-ink" : "text-ink-3")}>
                                            {d.overdue ? "Overdue · " : "Fix by "}
                                            <FormattedDate value={d.targetDate} />
                                        </span>
                                    )}
                                </li>
                            ))}
                        </ul>
                    )}
                </SectionCard>
            </div>
        </>
    );
}
