/**
 * File: features/maintenance/defects/components/linked-defect-card.tsx
 * Purpose: The DLP defect a work request became (Step 36) — number, status, what it means ("The contractor has been asked to
 *          fix it"), fix-by date, rectified / closed. Read-only for the requester (no defect permission needed: the data comes
 *          with the request, without the contractor or notes); reviewers with defects.view also get a link.
 */
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import Badge from "@/components/ui/badge";
import FormattedDate from "@/components/ui/formatted-date";
import SectionCard, { InfoGrid, InfoItem } from "@/components/ui/section-card";
import type { LinkedDefect } from "../../work-requests/types";
import { DEFECT_STATUS_HELP, DEFECT_STATUS_LABEL, DEFECT_STATUS_TONE } from "../tones";

export default function LinkedDefectCard({ defect: d, canOpen }: { defect: LinkedDefect; canOpen: boolean }) {
    return (
        <SectionCard icon={ShieldCheck} title="Building defect" description="Handled under the building's warranty (DLP)">
            <div className="mb-4 flex flex-wrap items-center gap-3">
                {canOpen ? (
                    <Link href={`/defects/${d.id}`} className="font-mono font-semibold text-primary-600 hover:underline">
                        {d.defectNumber}
                    </Link>
                ) : (
                    <span className="font-mono font-semibold text-ink">{d.defectNumber}</span>
                )}
                <Badge tone={DEFECT_STATUS_TONE[d.status]} dot>
                    {DEFECT_STATUS_LABEL[d.status]}
                </Badge>
            </div>
            <p className="mb-4 text-small text-ink-2">{DEFECT_STATUS_HELP[d.status]}</p>
            <InfoGrid>
                <InfoItem label="Fix by" value={d.targetDate && <FormattedDate value={d.targetDate} />} />
                <InfoItem label="Fixed" value={d.rectifiedAt && <FormattedDate value={d.rectifiedAt} time />} />
                <InfoItem label="Closed" value={d.closedAt && <FormattedDate value={d.closedAt} time />} />
                <InfoItem label="Last update" value={d.updatedAt && <FormattedDate value={d.updatedAt} time />} />
            </InfoGrid>
        </SectionCard>
    );
}
