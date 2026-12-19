/**
 * File: features/maintenance/work-requests/components/linked-work-order-card.tsx
 * Purpose: The work order a request became — number, status and progress (started, completed, closed,
 *          completion notes). Read-only for the requester (no work-order permission needed: the data
 *          comes with the request); reviewers also get a link to the work order.
 */
import Link from "next/link";
import { Wrench } from "lucide-react";
import Badge from "@/components/ui/badge";
import FormattedDate from "@/components/ui/formatted-date";
import SectionCard, { InfoGrid, InfoItem } from "@/components/ui/section-card";
import { WO_STATUS_LABEL, WO_STATUS_TONE } from "../../work-orders/tones";
import type { LinkedWorkOrder } from "../types";
import { Tx } from "@/i18n/tx";

// Requester-friendly meaning of each work-order status
const WO_STATUS_HELP: Record<LinkedWorkOrder["status"], string> = {
    OPEN: "Waiting for a technician to start.",
    IN_PROGRESS: "A technician is working on it.",
    ON_HOLD: "Paused for now (e.g. waiting for parts).",
    COMPLETED: "The work is done and waiting for final approval.",
    CLOSED: "Done and approved.",
    CANCELLED: "The work order was cancelled.",
};

export default function LinkedWorkOrderCard({ workOrder: w, canOpen }: { workOrder: LinkedWorkOrder; canOpen: boolean }) {
    return (
        <SectionCard icon={Wrench} title="Work Order" description="Created from this request">
            <div className="mb-4 flex flex-wrap items-center gap-3">
                {canOpen ? (
                    <Link href={`/work-orders/${w.id}`} className="font-mono font-semibold text-primary-600 hover:underline">
                        {w.woNumber}
                    </Link>
                ) : (
                    <span className="font-mono font-semibold text-ink">{w.woNumber}</span>
                )}
                <Badge tone={WO_STATUS_TONE[w.status]} dot>
                    {WO_STATUS_LABEL[w.status]}
                </Badge>
            </div>
            <p className="mb-4 text-small text-ink-2"><Tx>{WO_STATUS_HELP[w.status]}</Tx></p>
            <InfoGrid>
                <InfoItem label="Started" value={w.startedAt && <FormattedDate value={w.startedAt} time />} />
                <InfoItem label="Completed" value={w.completedAt && <FormattedDate value={w.completedAt} time />} />
                <InfoItem label="Closed" value={w.closedAt && <FormattedDate value={w.closedAt} time />} />
                <InfoItem label="Last update" value={w.updatedAt && <FormattedDate value={w.updatedAt} time />} />
            </InfoGrid>
            {w.completionNotes && (
                <div className="mt-4 rounded-control bg-bg px-4 py-3">
                    <p className="text-caption font-semibold text-ink-2"><Tx>What was done</Tx></p>
                    <p className="whitespace-pre-line text-small text-ink">{w.completionNotes}</p>
                </div>
            )}
        </SectionCard>
    );
}
