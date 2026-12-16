/**
 * File: features/leasing/rent/components/notices-panel.tsx
 * Purpose: "Notices" tab of a lease (Step 41, rent.view): the overdue notices and reminders emailed to the tenant — stage, rent,
 *          address, status. Warns when the tenant has no email address, or when notices are switched off. Server component.
 */
import { BellRing, TriangleAlert } from "lucide-react";
import Badge from "@/components/ui/badge";
import EmptyState from "@/components/ui/empty-state";
import FormattedDate from "@/components/ui/formatted-date";
import { EMAIL_STATUS_LABEL, EMAIL_STATUS_TONE } from "@/features/email-log/types";
import { formatMoney } from "@/lib/format";
import { NOTICE_STAGE_LABEL } from "../tones";
import type { LeaseNotices } from "../types";

export default function NoticesPanel({ notices }: { notices: LeaseNotices }) {
    return (
        <div className="space-y-4">
            {!notices.recipientEmail && (
                <p role="alert" className="flex items-center gap-2 rounded-control border border-warning-line bg-warning-soft px-4 py-3 text-small text-warning-ink">
                    <TriangleAlert className="size-4 shrink-0" />
                    The tenant has no email address — no notices can be sent. Add one to the Master Tenant or the tenant party.
                </p>
            )}
            {!notices.automatic && <p className="text-small text-ink-3">Overdue notices are switched off (Settings → Email).</p>}

            {notices.rows.length === 0 ? (
                <EmptyState icon={BellRing} title="No notices" description="No overdue notice was sent for this lease." />
            ) : (
                <ul className="divide-y divide-border rounded-card border border-border">
                    {notices.rows.map((n) => (
                        <li key={n.id} className="flex flex-wrap items-start gap-x-6 gap-y-2 px-4 py-3 text-small">
                            <div className="w-40">
                                <p className="font-semibold text-ink">{NOTICE_STAGE_LABEL[n.stage]}</p>
                                <p className="text-caption text-ink-3">
                                    <FormattedDate value={n.createdAt} time />
                                </p>
                            </div>
                            <div className="w-56">
                                <p className="text-ink-2">
                                    Rent {n.installmentNumber}, due <FormattedDate value={n.dueDate} />
                                </p>
                                <p className="text-caption text-ink-3">{formatMoney(n.balance)} to pay then</p>
                            </div>
                            <div className="min-w-0 flex-1">
                                <p dir="ltr" className="break-all text-start text-ink-2">{n.toEmail}</p>
                                {n.note && <p className="text-caption text-ink-3">{n.note}</p>}
                            </div>
                            <div className="text-end">
                                {n.emailStatus && <Badge tone={EMAIL_STATUS_TONE[n.emailStatus]}>{EMAIL_STATUS_LABEL[n.emailStatus]}</Badge>}
                                {n.sentAt && (
                                    <p className="mt-1 text-caption text-ink-3">
                                        <FormattedDate value={n.sentAt} time />
                                    </p>
                                )}
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
