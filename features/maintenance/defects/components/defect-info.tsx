/**
 * File: features/maintenance/defects/components/defect-info.tsx
 * Purpose: Read-only cards of the defect page (server components):
 *          - DefectDetailsCard: description, category, severity, place, reported by / on, linked request / work order
 *          - EligibilityCard: the office's decision next to what the DLP rule said (override = warning box with the reason),
 *            the DLP period it is claimed under; before sending, the rule's live answer
 *          - ContractorCard: contractor, sent, fix-by date (overdue in red), rectified, reopened N times, verified / closed
 *          - InspectionsCard: every joint inspection (date, attendees, findings, agreed action, new date, photo count)
 */
import Link from "next/link";
import { Bug, ClipboardList, HardHat, ShieldCheck, ShieldX, Users } from "lucide-react";
import Badge from "@/components/ui/badge";
import FormattedDate from "@/components/ui/formatted-date";
import SectionCard, { InfoGrid, InfoItem } from "@/components/ui/section-card";
import { cn } from "@/lib/utils";
import { WO_STATUS_LABEL } from "../../work-orders/tones";
import { DEFECT_STATUS_LABEL, SEVERITY_LABEL, SEVERITY_TONE, SOURCE_LABEL } from "../tones";
import type { DefectDetail } from "../types";

// ---------- Details ----------

export function DefectDetailsCard({ defect: d, links }: { defect: DefectDetail; links: { requests: boolean; workOrders: boolean; places: boolean } }) {
    const place = [d.levelName, d.unitNumber].filter(Boolean).join(" • ") || "Whole building / common area";
    return (
        <SectionCard icon={Bug} title="Defect" description={d.categoryName ?? "No category"}>
            <p className="mb-5 whitespace-pre-line text-body text-ink">{d.description}</p>
            <InfoGrid>
                <InfoItem label="Severity" value={<Badge tone={SEVERITY_TONE[d.severity]}>{SEVERITY_LABEL[d.severity]}</Badge>} />
                <InfoItem
                    label="Building"
                    value={
                        links.places ? (
                            <Link href={`/locations/buildings/${d.buildingId}`} className="text-primary-600 hover:underline">
                                {d.buildingName}
                            </Link>
                        ) : (
                            d.buildingName
                        )
                    }
                />
                <InfoItem
                    label="Place"
                    value={
                        links.places && d.unitId ? (
                            <Link href={`/locations/units/${d.unitId}`} className="text-primary-600 hover:underline">
                                {place}
                            </Link>
                        ) : (
                            place
                        )
                    }
                />
                <InfoItem label="Found by" value={`${d.reporterName} (${SOURCE_LABEL[d.source]})`} />
                <InfoItem label="Reported on" value={<FormattedDate value={d.reportedOn} />} />
                <InfoItem label="Recorded" value={<FormattedDate value={d.createdAt} time />} />
                {d.request && (
                    <InfoItem
                        label="From request"
                        value={
                            links.requests ? (
                                <Link href={`/work-requests/${d.request.id}`} className="font-mono text-primary-600 hover:underline">
                                    {d.request.requestNumber}
                                </Link>
                            ) : (
                                <span className="font-mono">{d.request.requestNumber}</span>
                            )
                        }
                    />
                )}
                {d.workOrder && (
                    <InfoItem
                        label={d.backCharge ? "Work order (back-charge)" : "Work order"}
                        value={
                            <>
                                {links.workOrders ? (
                                    <Link href={`/work-orders/${d.workOrder.id}`} className="font-mono text-primary-600 hover:underline">
                                        {d.workOrder.woNumber}
                                    </Link>
                                ) : (
                                    <span className="font-mono">{d.workOrder.woNumber}</span>
                                )}{" "}
                                · {WO_STATUS_LABEL[d.workOrder.status]}
                            </>
                        }
                    />
                )}
                {d.cancelReason && <InfoItem label="Cancelled because" value={d.cancelReason} />}
            </InfoGrid>
        </SectionCard>
    );
}

// ---------- DLP eligibility ----------

export function EligibilityCard({ defect: d, canSeePeriods }: { defect: DefectDetail; canSeePeriods: boolean }) {
    const decided = d.eligible !== null;
    const check = d.eligibilityCheck;
    // Before sending: the live rule; after: what the rule said at the decision
    const ruleEligible = check ? check.eligible : d.ruleEligible;
    const ruleReason = check ? check.reason : d.ruleReason;

    return (
        <SectionCard icon={ShieldCheck} title="DLP eligibility" description="Is the contractor liable for it?">
            {/* What the rule says */}
            <div className={cn("mb-4 flex items-start gap-2 rounded-control border px-3 py-2 text-small", ruleEligible ? "border-success-line bg-success-soft text-success-ink" : "border-border bg-bg text-ink-2")}>
                {ruleEligible ? <ShieldCheck className="mt-0.5 size-4 shrink-0" /> : <ShieldX className="mt-0.5 size-4 shrink-0" />}
                <span>
                    <span className="font-semibold">DLP rule{check ? " (now)" : ""}:</span> {ruleReason}
                </span>
            </div>

            {decided ? (
                <InfoGrid>
                    <InfoItem label="Decision" value={<Badge tone={d.eligible ? "success" : "neutral"}>{d.eligible ? "Eligible — contractor fixes it" : "Not eligible"}</Badge>} />
                    <InfoItem
                        label="DLP period"
                        value={
                            d.dlpPeriod &&
                            (canSeePeriods ? (
                                <Link href={`/dlp-periods/${d.dlpPeriod.id}`} className="font-mono text-primary-600 hover:underline">
                                    {d.dlpPeriod.code}
                                </Link>
                            ) : (
                                <span className="font-mono">{d.dlpPeriod.code}</span>
                            ))
                        }
                    />
                    <InfoItem label="Assessed by" value={d.assessedByName} />
                    <InfoItem label="Assessed" value={d.assessedAt && <FormattedDate value={d.assessedAt} time />} />
                </InfoGrid>
            ) : (
                <p className="text-small text-ink-3">Not assessed yet — the office confirms or overrides the rule.</p>
            )}

            {/* Override or reason */}
            {d.eligibilityReason && (
                <div className={cn("mt-4 rounded-control px-4 py-3", d.eligibilityOverridden ? "border border-warning-line bg-warning-soft" : "bg-bg")}>
                    <p className={cn("text-caption font-semibold", d.eligibilityOverridden ? "text-warning-ink" : "text-ink-2")}>{d.eligibilityOverridden ? "Override of the rule — reason" : "Reason"}</p>
                    <p className="whitespace-pre-line text-small text-ink">{d.eligibilityReason}</p>
                </div>
            )}
        </SectionCard>
    );
}

// ---------- Contractor ----------

export function ContractorCard({ defect: d }: { defect: DefectDetail }) {
    if (!d.vendorName && !d.dlpPeriod) return null;
    return (
        <SectionCard icon={HardHat} title="Contractor" description={d.sentAt ? DEFECT_STATUS_LABEL[d.status] : "Not sent yet"}>
            <InfoGrid>
                <InfoItem label="Contractor" value={d.vendorName ?? d.dlpPeriod?.vendorName} />
                <InfoItem label="DLP ends" value={d.dlpPeriod && <FormattedDate value={d.dlpPeriod.endDate} />} />
                <InfoItem label="Sent" value={d.sentAt && <FormattedDate value={d.sentAt} time />} />
                <InfoItem
                    label="Fix by"
                    value={
                        d.targetDate && (
                            <span className={cn(d.overdue && "font-semibold text-danger-ink")}>
                                <FormattedDate value={d.targetDate} />
                                {d.overdue && " · overdue"}
                            </span>
                        )
                    }
                />
                <InfoItem label="Rectified" value={d.rectifiedAt && <FormattedDate value={d.rectifiedAt} time />} />
                <InfoItem label="Reopened" value={d.reopenCount > 0 ? `${d.reopenCount} time(s)` : undefined} />
                <InfoItem label="Verified & closed" value={d.closedAt && <>{d.closedByName} · <FormattedDate value={d.closedAt} time /></>} />
            </InfoGrid>
            {d.rectificationNote && (
                <div className="mt-4 rounded-control bg-bg px-4 py-3">
                    <p className="text-caption font-semibold text-ink-2">What the contractor did</p>
                    <p className="whitespace-pre-line text-small text-ink">{d.rectificationNote}</p>
                </div>
            )}
        </SectionCard>
    );
}

// ---------- Joint inspections ----------

export function InspectionsCard({ defect: d }: { defect: DefectDetail }) {
    if (!d.inspections.length) return null;
    return (
        <SectionCard icon={Users} title={`Joint inspections (${d.inspections.length})`} description="Office and contractor on site">
            <ol className="space-y-4">
                {[...d.inspections].reverse().map((i) => (
                    <li key={i.id} className="rounded-control border border-border p-4">
                        <div className="mb-2 flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-ink">
                                <FormattedDate value={i.inspectedOn} />
                            </span>
                            <Badge tone={i.agreedAction === "RECTIFY" ? "indigo" : "neutral"}>{i.agreedAction === "RECTIFY" ? "Contractor rectifies" : "Not the contractor's liability"}</Badge>
                            {i.targetDate && (
                                <span className="text-caption text-ink-3">
                                    New fix-by date <FormattedDate value={i.targetDate} />
                                </span>
                            )}
                        </div>
                        <p className="whitespace-pre-line text-small text-ink">{i.findings}</p>
                        <p className="mt-2 text-caption text-ink-3">
                            <ClipboardList className="me-1 inline size-3.5" />
                            {i.attendees.join(", ")}
                            {i.contractorRep && ` · contractor: ${i.contractorRep}`}
                            {i.photoIds.length > 0 && ` · ${i.photoIds.length} photo(s)`} · recorded by {i.recordedByName}
                        </p>
                    </li>
                ))}
            </ol>
        </SectionCard>
    );
}
