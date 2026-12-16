"use client";
/**
 * File: features/communication/components/newsletter-actions.tsx
 * Purpose: Actions on a newsletter's page (Step 42): Send (with the number of residents and those without email, and whether emails
 *          go out), Schedule (company time), cancel the schedule, "Send test to me", edit, delete a draft. A sent one has none.
 */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarClock, CalendarX2, CheckCircle2, MailCheck, Newspaper, Pencil, Send, Trash2 } from "lucide-react";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Field, { inputClass } from "@/components/ui/form/field";
import FormattedDate from "@/components/ui/formatted-date";
import Modal from "@/components/ui/modal";
import RowMenu from "@/components/ui/row-menu";
import { useTimeZone } from "@/lib/time-zone";
import { cn } from "@/lib/utils";
import { deleteNewsletter, scheduleNewsletter, sendNewsletter, sendTestNewsletter, unscheduleNewsletter } from "../actions";
import type { AudienceCount, Can, FormOptions, Newsletter } from "../types";
import { useAction } from "../use-action";
import { ReachText } from "./audience-picker";
import NewsletterForm from "./newsletter-form";
import { ActionDialog, PRIMARY_BUTTON, SECONDARY_BUTTON } from "./parts";

type NewsletterActionsProps = { newsletter: Newsletter; count: AudienceCount; emailsOn: boolean; can: Can; options?: FormOptions };

export default function NewsletterActions({ newsletter: n, count, emailsOn, can, options }: NewsletterActionsProps) {
    const router = useRouter();
    const tz = useTimeZone();
    const [dialog, setDialog] = useState<"edit" | "send" | "schedule" | "delete" | null>(null);
    const [at, setAt] = useState("");
    const [message, setMessage] = useState<string | null>(null);
    const { pending, error, setError, run } = useAction();
    const open = (next: typeof dialog) => (setError(null), setMessage(null), setDialog(next));
    const close = () => setDialog(null);

    if (n.status === "SENT") return null;
    const draft = n.status === "DRAFT";
    const test = () => run(() => sendTestNewsletter(n.id), ({ to }) => setMessage(`A test is on its way to ${to}`));

    return (
        <div className="flex flex-wrap items-center gap-2">
            {/* ---------- Buttons ---------- */}
            {can.edit && (
                <button type="button" onClick={test} disabled={pending} className={SECONDARY_BUTTON}>
                    <MailCheck className="size-4" /> Send test to me
                </button>
            )}
            {can.approve && draft && (
                <button type="button" onClick={() => open("schedule")} className={SECONDARY_BUTTON}>
                    <CalendarClock className="size-4" /> Schedule
                </button>
            )}
            {can.approve && !draft && (
                <button type="button" onClick={() => run(() => unscheduleNewsletter(n.id))} disabled={pending} className={SECONDARY_BUTTON}>
                    <CalendarX2 className="size-4" /> Cancel schedule
                </button>
            )}
            {can.approve && (
                <button type="button" onClick={() => open("send")} className={PRIMARY_BUTTON}>
                    <Send className="size-4" /> Send now
                </button>
            )}
            {draft && ((can.edit && options) || can.delete) && (
                <RowMenu
                    items={[
                        { label: "Edit", icon: Pencil, onSelect: () => open("edit"), hidden: !can.edit || !options },
                        { label: "Delete draft", icon: Trash2, onSelect: () => open("delete"), danger: true, hidden: !can.delete },
                    ]}
                />
            )}

            {/* Result of an action without a dialog */}
            {(message || (error && !dialog)) && (
                <p role="status" className={cn("flex w-full items-center gap-2 text-small font-medium", message ? "text-success-ink" : "text-danger")}>
                    {message && <CheckCircle2 className="size-4" />}
                    {message ?? error}
                </p>
            )}

            {/* ---------- Send ---------- */}
            <ActionDialog open={dialog === "send"} icon={Send} title="Send now" confirmLabel="Send" pending={pending} error={error} disabled={count.residents === 0} onConfirm={() => run(() => sendNewsletter(n.id), close)} onClose={close}>
                <p>
                    <span className="font-semibold text-ink">{n.title}</span> goes to:
                </p>
                <ReachText count={count} />
                <EmailNote emailsOn={emailsOn} />
                <p>After sending it can&apos;t be changed or deleted.</p>
            </ActionDialog>

            {/* ---------- Schedule ---------- */}
            <ActionDialog open={dialog === "schedule"} icon={CalendarClock} title="Schedule" confirmLabel="Schedule" pending={pending} error={error} disabled={!at} onConfirm={() => run(() => scheduleNewsletter(n.id, at), close)} onClose={close}>
                <Field label="Send on" htmlFor="schedule-at" required hint={`Company time (${tz})`}>
                    <input id="schedule-at" type="datetime-local" value={at} onChange={(e) => setAt(e.target.value)} className={cn(inputClass, "h-10")} />
                </Field>
                <p>It goes to everybody who lives in the chosen places at that moment. Today:</p>
                <ReachText count={count} />
                <EmailNote emailsOn={emailsOn} />
            </ActionDialog>

            <ConfirmDialog
                open={dialog === "delete"}
                title="Delete draft"
                message={<>Delete the draft &quot;{n.title}&quot; and its files?</>}
                confirmLabel="Delete"
                pending={pending}
                error={error}
                onConfirm={() => run(() => deleteNewsletter(n.id), () => router.push("/newsletters"))}
                onClose={close}
            />

            {/* Edit: the same form as New — mounts only while open */}
            {options && (
                <Modal open={dialog === "edit"} onClose={close} className="max-w-3xl" icon={Newspaper} title="Edit newsletter">
                    {dialog === "edit" && <NewsletterForm options={options} newsletter={n} onCancel={close} onSaved={close} />}
                </Modal>
            )}
        </div>
    );
}

// Emails on or off (server or company switch): nobody should expect emails that never go out
function EmailNote({ emailsOn }: { emailsOn: boolean }) {
    return emailsOn ? (
        <p>Each resident gets it in Messages and by email. Large sends go out at about 25 emails a minute.</p>
    ) : (
        <p className="font-medium text-warning-ink">Emails are switched off (Settings → Email): residents get it only in Messages, and no email follows later.</p>
    );
}

// "Scheduled for …" / "It went back to draft because …" under the page header
export function ScheduleNote({ newsletter: n }: { newsletter: Newsletter }) {
    if (n.status === "SCHEDULED" && n.scheduledFor) {
        return (
            <p className="mb-6 rounded-control border border-primary-100 bg-primary-50 px-4 py-3 text-small text-primary-700">
                Scheduled for <FormattedDate value={n.scheduledFor} time /> by {n.scheduledByName}. Cancel the schedule to change it.
            </p>
        );
    }
    if (n.status === "DRAFT" && n.scheduleNote) return <p className="mb-6 rounded-control border border-warning-line bg-warning-soft px-4 py-3 text-small text-warning-ink">It was not sent as planned: {n.scheduleNote}</p>;
    return null;
}
