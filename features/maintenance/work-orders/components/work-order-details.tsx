/**
 * File: features/maintenance/work-orders/components/work-order-details.tsx
 * Purpose: Left side of the work-order page — Details (incl. the PPM plan it came from), Location & Asset
 *          (links; a SINGLE-mode PPM work order lists all its assets), Assignees (+ the vendor), and Completion
 *          (notes, labor, signature, closed by) once the work is done.
 */
import FormattedDate from "@/components/ui/formatted-date";
import Link from "next/link";
import { CircleCheck, ClipboardList, MapPin, Truck, Users } from "lucide-react";
import Badge from "@/components/ui/badge";
import SectionCard, { InfoGrid, InfoItem } from "@/components/ui/section-card";
import { avatarColor, formatDate, formatMoney, initials } from "@/lib/format";
import { cn } from "@/lib/utils";
import { formatMinutes } from "../../ppm/tones";
import { WO_PRIORITY_LABEL, WO_PRIORITY_TONE } from "../tones";
import type { WorkOrder } from "../types";

export default function WorkOrderDetails({ workOrder: w }: { workOrder: WorkOrder }) {
    const done = !!w.completedAt || w.status === "CLOSED";

    return (
        <div className="space-y-6">
            {/* ---------- Details ---------- */}
            <SectionCard icon={ClipboardList} title="Details" description={<>Created <FormattedDate value={w.createdAt} />{w.createdByName ? ` by ${w.createdByName}` : ""}</>}>
                {w.description && <p className="mb-5 whitespace-pre-line text-ink-2">{w.description}</p>}
                <InfoGrid>
                    <InfoItem label="Category" value={w.categoryName && <Badge tone={w.categoryColor ?? "neutral"}>{w.categoryName}</Badge>} />
                    <InfoItem label="Priority" value={w.priority && <Badge tone={WO_PRIORITY_TONE[w.priority]}>{WO_PRIORITY_LABEL[w.priority]}</Badge>} />
                    <InfoItem
                        label="Due Date"
                        value={
                            w.dueDate && (
                                <span className={cn(w.overdue && "font-semibold text-danger-ink")}>
                                    {formatDate(w.dueDate)} {w.overdue && <Badge tone="danger">Overdue</Badge>}
                                </span>
                            )
                        }
                    />
                    <InfoItem
                        label="Requester"
                        value={
                            w.request ? (
                                <>
                                    {w.requesterDisplay ?? "-"} ·{" "}
                                    <Link href={`/work-requests/${w.request.id}`} className="font-mono text-primary-600 hover:underline">
                                        {w.request.requestNumber}
                                    </Link>
                                </>
                            ) : (
                                w.requesterDisplay
                            )
                        }
                    />
                    {w.ppmPlan && (
                        <InfoItem
                            label="PPM Plan"
                            value={
                                <Link href={`/ppm/${w.ppmPlan.id}`} className="text-primary-600 hover:underline">
                                    <span className="font-mono">{w.ppmPlan.planNumber}</span> — {w.ppmPlan.title}
                                </Link>
                            }
                        />
                    )}
                    {w.estimatedMinutes !== undefined && <InfoItem label="Estimated Time" value={formatMinutes(w.estimatedMinutes)} />}
                    <InfoItem label="Started" value={w.startedAt && <FormattedDate value={w.startedAt} time />} />
                    <InfoItem label="Completed" value={w.completedAt && <FormattedDate value={w.completedAt} time />} />
                </InfoGrid>
            </SectionCard>

            {/* ---------- Location + asset ---------- */}
            <SectionCard icon={MapPin} title="Location & Asset">
                <InfoGrid>
                    <InfoItem
                        label="Building"
                        value={
                            <Link href={`/locations/buildings/${w.buildingId}`} className="text-primary-600 hover:underline">
                                {w.buildingName}
                            </Link>
                        }
                    />
                    <InfoItem label="Level" value={w.levelName ?? "Whole building"} />
                    <InfoItem
                        label="Unit / Area"
                        value={
                            w.unitId ? (
                                <Link href={`/locations/units/${w.unitId}`} className="font-mono text-primary-600 hover:underline">
                                    {w.unitNumber}
                                </Link>
                            ) : (
                                "-"
                            )
                        }
                    />
                    <InfoItem
                        label={w.ppmAssets.length ? `Assets (${w.ppmAssets.length})` : "Asset"}
                        value={
                            w.ppmAssets.length ? (
                                <ul className="space-y-1">
                                    {w.ppmAssets.map((a) => (
                                        <li key={a.id}>
                                            <Link href={`/assets/${a.id}`} className="text-primary-600 hover:underline">
                                                <span className="font-mono">{a.assetCode}</span> — {a.name}
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                            w.assetId && (
                                <Link href={`/assets/${w.assetId}`} className="text-primary-600 hover:underline">
                                    <span className="font-mono">{w.assetCode}</span> — {w.assetName}
                                </Link>
                            ))
                        }
                    />
                </InfoGrid>
            </SectionCard>

            {/* ---------- Assignees ---------- */}
            <SectionCard icon={Users} title={`Assignees (${w.assignees.length})`} description={w.vendor ? "Staff and vendor" : undefined}>
                {w.assignees.length ? (
                    <ul className="grid gap-3 sm:grid-cols-2">
                        {w.assignees.map((a) => (
                            <li key={a.id} className="flex items-center gap-3">
                                <span className={cn("grid size-9 place-items-center rounded-full text-small font-semibold text-white", avatarColor(a.name))}>{initials(a.name)}</span>
                                <span>
                                    <span className="block font-medium text-ink">{a.name}</span>
                                    <span className="block font-mono text-caption text-ink-3">{a.employeeId}</span>
                                </span>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="text-ink-3">{w.vendor ? "No staff assigned — the vendor does the work." : "Nobody assigned yet."}</p>
                )}
                {/* External contractor */}
                {w.vendor && (
                    <p className="mt-4 flex items-center gap-2 border-t border-border pt-4 text-ink">
                        <Truck className="size-4 text-ink-3" />
                        <span className="font-medium">{w.vendor.name}</span>
                        <span className="font-mono text-caption text-ink-3">{w.vendor.vendorCode}</span>
                    </p>
                )}
            </SectionCard>

            {/* ---------- Completion (after the work is done) ---------- */}
            {done && (
                <SectionCard icon={CircleCheck} title="Completion">
                    {w.completionNotes && <p className="mb-5 whitespace-pre-line text-ink-2">{w.completionNotes}</p>}
                    <InfoGrid>
                        <InfoItem label="Labor Hours" value={w.laborHours !== undefined ? `${w.laborHours} h` : undefined} />
                        <InfoItem label="Labor Cost" value={w.laborCost !== undefined ? formatMoney(w.laborCost) : undefined} />
                        <InfoItem label="Signed by" value={w.signatureName} />
                        <InfoItem label="Closed" value={w.closedAt && <><FormattedDate value={w.closedAt} time />{w.closedByName ? ` by ${w.closedByName}` : ""}</>} />
                    </InfoGrid>
                </SectionCard>
            )}
        </div>
    );
}
