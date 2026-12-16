"use client";
/**
 * File: features/email-log/components/email-log-table.tsx
 * Purpose: Rows of the Email log (Step 41), one server page at a time: when, to whom, subject, status (with the reason when it
 *          failed or was cancelled) and "Send again" (email-log.edit) after a confirmation.
 */
import { useMemo, useState, useTransition } from "react";
import { Mail, RotateCw } from "lucide-react";
import Badge from "@/components/ui/badge";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import DataTable from "@/components/ui/data-table/data-table";
import { columnHelper } from "@/components/ui/data-table/features";
import EmptyState from "@/components/ui/empty-state";
import FormattedDate from "@/components/ui/formatted-date";
import { resendEmail } from "../actions";
import { EMAIL_STATUS_LABEL, EMAIL_STATUS_TONE, emailTypeLabel, type EmailRow } from "../types";

const col = columnHelper<EmailRow>();

export default function EmailLogTable({ data, canResend }: { data: EmailRow[]; canResend: boolean }) {
    const [selected, setSelected] = useState<EmailRow | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    const resend = () =>
        startTransition(async () => {
            if (!selected) return;
            const result = await resendEmail(selected.id);
            if (!result.ok) return setError(result.error);
            setSelected(null);
        });

    // Columns use setSelected → built inside the component
    const columns = useMemo(
        () => [
            col.accessor("createdAt", {
                header: () => <span>When</span>,
                cell: ({ row: { original: e } }) => (
                    <div className="whitespace-nowrap text-small text-ink-2">
                        <FormattedDate value={e.createdAt} time />
                        <p className="text-caption text-ink-3">{e.createdByName}</p>
                    </div>
                ),
                meta: { className: "w-40" },
            }),
            col.accessor("to", {
                header: () => <span>To</span>,
                cell: ({ row: { original: e } }) => (
                    <span dir="ltr" className="text-small break-all text-ink">
                        {e.to}
                    </span>
                ),
            }),
            col.accessor("subject", {
                header: () => <span>Email</span>,
                cell: ({ row: { original: e } }) => (
                    <div className="text-small">
                        <p className="text-ink">{e.subject}</p>
                        <p className="text-caption text-ink-3">
                            {emailTypeLabel(e.type)}
                            {e.resendOfId && " · sent again"}
                        </p>
                    </div>
                ),
            }),
            col.accessor("status", {
                header: () => <span>Status</span>,
                cell: ({ row: { original: e } }) => (
                    <div className="space-y-1 text-caption text-ink-3">
                        <Badge tone={EMAIL_STATUS_TONE[e.status]}>{EMAIL_STATUS_LABEL[e.status]}</Badge>
                        {e.sentAt && (
                            <p>
                                <FormattedDate value={e.sentAt} time />
                            </p>
                        )}
                        {e.status !== "SENT" && e.lastError && <p className="max-w-64 break-words">{e.lastError}</p>}
                        {e.status === "FAILED" && <p>{e.nextAttemptAt ? <>Next try <FormattedDate value={e.nextAttemptAt} time /></> : `Given up after ${e.attempts} tries`}</p>}
                    </div>
                ),
            }),
            ...(canResend
                ? [
                      col.display({
                          id: "actions",
                          header: () => <span className="sr-only">Actions</span>,
                          cell: ({ row: { original: e } }) =>
                              e.canResend && (
                                  <button
                                      type="button"
                                      onClick={() => {
                                          setError(null);
                                          setSelected(e);
                                      }}
                                      className="inline-flex items-center gap-1.5 rounded-control px-2 py-1 text-small font-medium whitespace-nowrap text-primary-600 hover:bg-primary-50"
                                  >
                                      <RotateCw className="size-4" />
                                      Send again
                                  </button>
                              ),
                          meta: { className: "w-32 text-end" },
                      }),
                  ]
                : []),
        ],
        [canResend],
    );

    return (
        <>
            <DataTable columns={columns} data={data} getRowId={(e) => e.id} showTips={false} paginate={false} emptyState={<EmptyState icon={Mail} title="No emails" description="Nothing matches these filters." />} />
            <ConfirmDialog
                open={!!selected}
                title="Send this email again?"
                message={
                    <>
                        &quot;{selected?.subject}&quot; goes to <span dir="ltr">{selected?.to}</span> once more, with the same text and files.
                    </>
                }
                confirmLabel="Send again"
                pending={pending}
                error={error}
                onConfirm={resend}
                onClose={() => setSelected(null)}
            />
        </>
    );
}
