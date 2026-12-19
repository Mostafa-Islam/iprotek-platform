/**
 * File: features/maintenance/work-requests/components/request-details.tsx
 * Purpose: Left side of the work-request page — the request (description, category, priority, who /
 *          when), where, and the review result (status explanation, reviewer, rejection reason).
 */
import Link from "next/link";
import { ClipboardList, Gavel, MapPin } from "lucide-react";
import Badge from "@/components/ui/badge";
import FormattedDate from "@/components/ui/formatted-date";
import SectionCard, { InfoGrid, InfoItem } from "@/components/ui/section-card";
import { WO_PRIORITY_LABEL, WO_PRIORITY_TONE } from "../../work-orders/tones";
import { WR_STATUS_HELP, WR_STATUS_LABEL, WR_STATUS_TONE } from "../tones";
import type { WorkRequest } from "../types";
import { Tx } from "@/i18n/tx";

// linkPlaces = the user may open location pages (requesters can't)
export default function RequestDetails({ request: r, linkPlaces }: { request: WorkRequest; linkPlaces: boolean }) {
    return (
        <div className="space-y-6">
            {/* ---------- The request ---------- */}
            <SectionCard icon={ClipboardList} title="Request" description={<><Tx>Sent by {r.requesterName} on</Tx> <FormattedDate value={r.createdAt} time /></>}>
                <p dir="auto" className="mb-5 whitespace-pre-line text-ink-2">{r.description}</p>
                <InfoGrid>
                    <InfoItem label="Category" value={r.categoryName && <Badge tone={r.categoryColor ?? "neutral"}>{r.categoryName}</Badge>} />
                    <InfoItem label="Priority (suggested)" value={r.priority && <Badge tone={WO_PRIORITY_TONE[r.priority]}>{WO_PRIORITY_LABEL[r.priority]}</Badge>} />
                </InfoGrid>
            </SectionCard>

            {/* ---------- Where ---------- */}
            <SectionCard icon={MapPin} title="Location">
                <InfoGrid>
                    <InfoItem
                        label="Building"
                        value={
                            linkPlaces ? (
                                <Link href={`/locations/buildings/${r.buildingId}`} className="text-primary-600 hover:underline">
                                    {r.buildingName}
                                </Link>
                            ) : (
                                r.buildingName
                            )
                        }
                    />
                    <InfoItem label="Level" value={r.levelName ?? "Whole building"} />
                    <InfoItem label="Unit / Area" value={r.unitNumber && <span className="font-mono">{r.unitNumber}</span>} />
                </InfoGrid>
            </SectionCard>

            {/* ---------- Review ---------- */}
            <SectionCard icon={Gavel} title="Review">
                <div className="mb-4 flex flex-wrap items-center gap-3">
                    <Badge tone={WR_STATUS_TONE[r.status]} dot>
                        {WR_STATUS_LABEL[r.status]}
                    </Badge>
                    <span className="text-small text-ink-2"><Tx>{WR_STATUS_HELP[r.status]}</Tx></span>
                </div>
                {r.rejectionReason && (
                    <div className="mb-4 rounded-control border border-danger-line bg-danger-soft px-4 py-3">
                        <p className="text-caption font-semibold text-danger-ink"><Tx>Reason</Tx></p>
                        <p dir="auto" className="whitespace-pre-line text-small text-ink">{r.rejectionReason}</p>
                    </div>
                )}
                {r.reviewedAt && (
                    <p className="text-caption text-ink-3">
                        <Tx>Reviewed {r.reviewedByName ? `by ${r.reviewedByName} ` : ""}on</Tx> <FormattedDate value={r.reviewedAt} time />
                    </p>
                )}
            </SectionCard>
        </div>
    );
}
