/**
 * File: features/maintenance/ppm/components/ppm-details.tsx
 * Purpose: Left side of the plan page — generator note (what was skipped), Details, Schedule
 *          (frequency, dates, next 3 due dates + their create-on dates), Location & Assets, Assignment
 *          and the Checklist copied into every work order.
 */
import Link from "next/link";
import { AlertTriangle, CalendarClock, ClipboardList, ListChecks, MapPin, Users } from "lucide-react";
import Badge from "@/components/ui/badge";
import FormattedDate from "@/components/ui/formatted-date";
import SectionCard, { InfoGrid, InfoItem } from "@/components/ui/section-card";
import { avatarColor, formatDate, initials } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ASSET_STATUS_LABEL, ASSET_STATUS_TONE } from "../../tones";
import type { AssetStatus } from "../../types";
import { WO_PRIORITY_LABEL, WO_PRIORITY_TONE } from "../../work-orders/tones";
import { addDays, isoDate, parseDate } from "../schedule";
import { formatMinutes } from "../tones";
import type { PpmPlanDetail } from "../types";

export default function PpmDetails({ plan: p }: { plan: PpmPlanDetail }) {
    const createOn = (due: string) => formatDate(isoDate(addDays(parseDate(due), -p.leadDays)));

    return (
        <div className="space-y-6">
            {/* ---------- What the generator skipped last time ---------- */}
            {p.lastRunNote && (
                <div role="note" className="flex items-start gap-3 rounded-card border border-warning-line bg-warning-soft px-4 py-3 text-small text-warning-ink">
                    <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                    <p>
                        <span className="font-semibold">Last run{p.lastRunAt && <> (<FormattedDate value={p.lastRunAt} time />)</>}:</span> {p.lastRunNote}
                    </p>
                </div>
            )}

            {/* ---------- Details ---------- */}
            <SectionCard icon={ClipboardList} title="Details" description={<>Created <FormattedDate value={p.createdAt} />{p.createdByName ? ` by ${p.createdByName}` : ""}</>}>
                {p.description && <p className="mb-5 whitespace-pre-line text-ink-2">{p.description}</p>}
                <InfoGrid>
                    <InfoItem label="PM Category" value={<Badge tone={p.categoryColor}>{p.categoryName}</Badge>} />
                    <InfoItem label="Work-Order Category" value={p.workOrderCategoryName} />
                    <InfoItem label="Priority" value={p.priority && <Badge tone={WO_PRIORITY_TONE[p.priority]}>{WO_PRIORITY_LABEL[p.priority]}</Badge>} />
                    <InfoItem label="Estimated Time" value={formatMinutes(p.estimatedMinutes)} />
                </InfoGrid>
            </SectionCard>

            {/* ---------- Schedule ---------- */}
            <SectionCard icon={CalendarClock} title="Schedule" description="Due dates follow the start date (no drift); short months use their last day">
                <InfoGrid>
                    <InfoItem label="Frequency" value={p.frequencyLabel} />
                    <InfoItem label="Create Work Order" value={p.leadDays ? `${p.leadDays} day(s) before the due date` : "On the due date"} />
                    <InfoItem label="Tenant Appointment" value={p.needsAppointment ? "Needed — each work order gets a visit to book with the resident" : "Not needed"} />
                    <InfoItem label="Start Date" value={formatDate(p.startDate)} />
                    <InfoItem label="End Date" value={p.endDate ? formatDate(p.endDate) : "No end date"} />
                    {p.status === "PAUSED" && (
                        <InfoItem label="Paused" value={p.pausedAt && <><FormattedDate value={p.pausedAt} />{p.pausedByName ? ` by ${p.pausedByName}` : ""}</>} />
                    )}
                </InfoGrid>
                <div className="mt-5">
                    <p className="mb-2 text-overline text-ink-3 uppercase">Next due dates</p>
                    {p.status === "PAUSED" ? (
                        <p className="text-small text-ink-3">Paused — resuming continues from today.</p>
                    ) : p.nextDueDates.length ? (
                        <ul className="space-y-1 text-small text-ink-2">
                            {p.nextDueDates.map((d) => (
                                <li key={d}>
                                    <span className="font-medium text-ink">{formatDate(d)}</span> · work order created {createOn(d)}
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-small text-ink-3">No more due dates — the plan has ended.</p>
                    )}
                </div>
            </SectionCard>

            {/* ---------- Location + assets ---------- */}
            <SectionCard icon={MapPin} title="Location & Assets" description={p.assets.length > 1 ? (p.workOrderMode === "PER_ASSET" ? "One work order per asset" : "One work order for all assets") : undefined}>
                <InfoGrid>
                    <InfoItem
                        label="Building"
                        value={
                            <Link href={`/locations/buildings/${p.buildingId}`} className="text-primary-600 hover:underline">
                                {p.buildingName}
                            </Link>
                        }
                    />
                    <InfoItem label="Level" value={p.levelName ?? "Whole building"} />
                    <InfoItem
                        label="Unit / Area"
                        value={
                            p.unitId ? (
                                <Link href={`/locations/units/${p.unitId}`} className="font-mono text-primary-600 hover:underline">
                                    {p.unitNumber}
                                </Link>
                            ) : (
                                "-"
                            )
                        }
                    />
                </InfoGrid>
                {p.assets.length > 0 && (
                    <ul className="mt-5 divide-y divide-border rounded-control border border-border">
                        {p.assets.map((a) => (
                            <li key={a.id} className="flex items-center justify-between gap-3 px-3 py-2 text-small">
                                <Link href={`/assets/${a.id}`} className="min-w-0 truncate text-primary-600 hover:underline">
                                    <span className="font-mono">{a.assetCode}</span> — {a.name}
                                </Link>
                                <Badge tone={ASSET_STATUS_TONE[a.status as AssetStatus] ?? "neutral"}>{ASSET_STATUS_LABEL[a.status as AssetStatus] ?? a.status}</Badge>
                            </li>
                        ))}
                    </ul>
                )}
            </SectionCard>

            {/* ---------- Assignment ---------- */}
            <SectionCard icon={Users} title="Assignment">
                {p.assignmentMode === "SKILL" ? (
                    <p className="text-ink-2">
                        By skill <Badge tone="indigo">{p.skill}</Badge> — each work order goes to the active staff member with this skill in {p.buildingName} who has the fewest
                        open work orders.
                    </p>
                ) : (
                    <ul className="grid gap-3 sm:grid-cols-2">
                        {p.assignees.map((a) => (
                            <li key={a.id} className="flex items-center gap-3">
                                <span className={cn("grid size-9 place-items-center rounded-full text-small font-semibold text-white", avatarColor(a.name))}>{initials(a.name)}</span>
                                <span>
                                    <span className="block font-medium text-ink">{a.name}</span>
                                    <span className="block font-mono text-caption text-ink-3">{a.employeeId}</span>
                                </span>
                            </li>
                        ))}
                    </ul>
                )}
            </SectionCard>

            {/* ---------- Checklist ---------- */}
            <SectionCard icon={ListChecks} title={`Checklist (${p.tasks.length})`} description="Copied into every work order; all items must be ticked before completing">
                {p.tasks.length ? (
                    <ol className="list-decimal space-y-1 ps-5 text-ink-2">
                        {p.tasks.map((t) => (
                            <li key={t.id}>{t.title}</li>
                        ))}
                    </ol>
                ) : (
                    <p className="text-ink-3">No checklist.</p>
                )}
            </SectionCard>
        </div>
    );
}
