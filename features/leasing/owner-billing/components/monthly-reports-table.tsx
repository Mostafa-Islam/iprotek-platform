"use client";
/**
 * File: features/leasing/owner-billing/components/monthly-reports-table.tsx
 * Purpose: "Monthly reports" of /owner-statements (Step 41, #18): choose a month → every management agreement that ran in it, why
 *          its report didn't go out yet ("Held – invoice not issued", no email address) or when it was sent, Open / Download
 *          the PDF, and Send now / Resend (owner-billing.edit). The state comes from the API; nothing is worked out here.
 */
import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download, ExternalLink, FileText, Info, RotateCw, Send } from "lucide-react";
import Badge from "@/components/ui/badge";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import DataTable from "@/components/ui/data-table/data-table";
import { columnHelper } from "@/components/ui/data-table/features";
import EmptyState from "@/components/ui/empty-state";
import FormattedDate from "@/components/ui/formatted-date";
import { inputClass } from "@/components/ui/form/field";
import { EMAIL_STATUS_LABEL, EMAIL_STATUS_TONE } from "@/features/email-log/types";
import { cn } from "@/lib/utils";
import { ownerReportUrl } from "../../paths";
import { resendMonthlyReport, sendMonthlyReport } from "../actions";
import type { MonthlyReportList, MonthlyReportRow } from "../types";

const col = columnHelper<MonthlyReportRow>();
const linkClass = "inline-flex h-8 items-center gap-1.5 rounded-control px-2 text-caption font-medium whitespace-nowrap";

// What happened to the report of one agreement
function ReportStatus({ row }: { row: MonthlyReportRow }) {
    const email = row.sent?.email;
    if (email) {
        return (
            <div className="space-y-1 text-caption text-ink-3">
                <Badge tone={EMAIL_STATUS_TONE[email.status]}>{EMAIL_STATUS_LABEL[email.status]}</Badge>
                <p>{email.sentAt ? <FormattedDate value={email.sentAt} time /> : email.lastError}</p>
                <p>
                    <span dir="ltr">{email.to}</span> · by {row.sent?.byName}
                </p>
            </div>
        );
    }
    if (row.state === "RUNNING") return <Badge tone="neutral">Month not over</Badge>;
    if (row.state === "HELD") {
        return (
            <div className="space-y-1 text-caption">
                <Badge tone="warning">Held – invoice not issued</Badge>
                <p>
                    <Link href={row.invoice ? `/owner-invoices/${row.invoice.id}` : "/owner-invoices"} className="text-primary-600 hover:underline">
                        {row.invoice ? `Issue ${row.invoice.code}` : "Generate the owner invoice"}
                    </Link>
                </p>
            </div>
        );
    }
    return <Badge tone={row.ownerEmail ? "neutral" : "warning"}>{row.ownerEmail ? "Not sent" : "No email address"}</Badge>;
}

export default function MonthlyReportsTable({ list, canSend }: { list: MonthlyReportList; canSend: boolean }) {
    const router = useRouter();
    const [selected, setSelected] = useState<MonthlyReportRow | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();
    const again = !!selected?.sent;

    const run = () =>
        startTransition(async () => {
            if (!selected) return;
            const result = await (again ? resendMonthlyReport : sendMonthlyReport)(selected.agreementId, list.month);
            if (!result.ok) return setError(result.error);
            setSelected(null);
        });

    // Columns use setSelected → built inside the component
    const columns = useMemo(
        () => [
            col.accessor("ownerName", {
                header: () => <span>Owner</span>,
                cell: ({ row: { original: r } }) => (
                    <div className="text-small">
                        <Link href={`/leasing/parties/${r.ownerId}`} className="font-medium text-primary-600 hover:underline">
                            {r.ownerName}
                        </Link>
                        <p className="text-caption text-ink-3">
                            {r.buildingName} · {r.agreementCode}
                        </p>
                    </div>
                ),
            }),
            col.accessor("periodStart", {
                header: () => <span>Period</span>,
                cell: ({ row: { original: r } }) => (
                    <span className="text-small whitespace-nowrap text-ink-2">
                        <FormattedDate value={r.periodStart} /> → <FormattedDate value={r.periodEnd} />
                    </span>
                ),
            }),
            col.display({ id: "state", header: () => <span>Report</span>, cell: ({ row }) => <ReportStatus row={row.original} /> }),
            col.display({
                id: "actions",
                header: () => <span className="sr-only">Actions</span>,
                cell: ({ row: { original: r } }) => {
                    const ready = !!r.sent || r.state === "READY";
                    const canEmail = r.sent ? r.sent.email?.canResend : r.state === "READY" && !!r.ownerEmail;
                    return (
                        <div className="flex flex-wrap items-center justify-end gap-1">
                            {ready && (
                                <>
                                    <a href={ownerReportUrl(r.agreementId, list.month)} target="_blank" rel="noopener noreferrer" className={cn(linkClass, "text-primary-600 hover:bg-primary-50")}>
                                        <ExternalLink className="size-3.5" />
                                        Open
                                    </a>
                                    <a href={ownerReportUrl(r.agreementId, list.month, true)} className={cn(linkClass, "text-ink-2 hover:bg-bg")}>
                                        <Download className="size-3.5" />
                                        Download PDF
                                    </a>
                                </>
                            )}
                            {canSend && canEmail && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setError(null);
                                        setSelected(r);
                                    }}
                                    className={cn(linkClass, "text-primary-600 hover:bg-primary-50")}
                                >
                                    {r.sent ? <RotateCw className="size-3.5" /> : <Send className="size-3.5 rtl:rotate-180" />}
                                    {r.sent ? "Resend" : "Send now"}
                                </button>
                            )}
                        </div>
                    );
                },
                meta: { className: "text-end" },
            }),
        ],
        [list.month, canSend],
    );

    return (
        <>
            <div className="mb-4 flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-2 text-small text-ink-2">
                    Month
                    <input
                        type="month"
                        value={list.month}
                        max={list.lastMonth}
                        onChange={(e) => e.target.value && router.push(`/owner-statements?view=reports&month=${e.target.value}`)}
                        className={cn(inputClass, "h-9 w-auto")}
                    />
                </label>
                <p className="flex items-center gap-1.5 text-small text-ink-3">
                    <Info className="size-4 shrink-0" />
                    {list.automatic ? `Sent by itself from day ${list.automatic} of the next month` : "Not sent by itself — use Send now, or switch it on in Settings → Email"}
                </p>
            </div>

            <DataTable columns={columns} data={list.rows} getRowId={(r) => r.agreementId} showTips={false} emptyState={<EmptyState icon={FileText} title="No agreements" description="No management agreement ran in this month." />} />

            <ConfirmDialog
                open={!!selected}
                title={again ? "Send this report again?" : "Send this report now?"}
                message={
                    <>
                        {again ? "The same PDF goes" : "The PDF is kept as it is now and goes"} to <span dir="ltr">{selected?.ownerEmail ?? selected?.sent?.email?.to}</span> ({selected?.ownerName}).
                    </>
                }
                confirmLabel={again ? "Resend" : "Send now"}
                pending={pending}
                error={error}
                onConfirm={run}
                onClose={() => setSelected(null)}
            />
        </>
    );
}
