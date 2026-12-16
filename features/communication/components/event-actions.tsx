"use client";
/**
 * File: features/communication/components/event-actions.tsx
 * Purpose: Actions on an event's page (Step 42): publish, cancel (with a reason residents see; says who is told by email), edit, delete a
 *          draft, attendees to Excel. A published one needs the approve permission to be changed, and not after it ended.
 */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarX2, CheckCircle2, FileSpreadsheet, PartyPopper, Pencil, Send, Trash2 } from "lucide-react";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Field, { inputClass } from "@/components/ui/form/field";
import Modal from "@/components/ui/modal";
import RowMenu from "@/components/ui/row-menu";
import { cn } from "@/lib/utils";
import { cancelEvent, deleteEvent, publishEvent } from "../actions";
import { attendeesExportUrl } from "../paths";
import type { Can, CommunityEventDetail, EventState, FormOptions } from "../types";
import { useAction } from "../use-action";
import EventForm from "./event-form";
import { ActionDialog, PRIMARY_BUTTON, SECONDARY_BUTTON } from "./parts";

type EventActionsProps = { event: CommunityEventDetail; state: EventState; can: Can; options?: FormOptions };

export default function EventActions({ event: e, state, can, options }: EventActionsProps) {
    const router = useRouter();
    const [dialog, setDialog] = useState<"edit" | "publish" | "cancel" | "delete" | null>(null);
    const [reason, setReason] = useState("");
    const [message, setMessage] = useState<string | null>(null);
    const { pending, error, setError, run } = useAction();
    const open = (next: typeof dialog) => (setError(null), setMessage(null), setDialog(next));
    const close = () => setDialog(null);

    const draft = state === "DRAFT";
    const canEdit = can.edit && !!options && (draft || (state === "PUBLISHED" && can.approve));
    const canDelete = can.delete && draft;

    const cancel = () =>
        run(
            () => cancelEvent(e.id, reason),
            ({ going, notified }) => {
                close();
                setMessage(going === 0 ? "Cancelled — nobody was going" : `Cancelled — ${notified} of ${going} residents who were going are told by email`);
            }
        );

    return (
        <div className="flex flex-wrap items-center gap-2">
            {/* ---------- Buttons ---------- */}
            {can.export && e.attendees.length > 0 && (
                <a href={attendeesExportUrl(e.id)} download className={SECONDARY_BUTTON}>
                    <FileSpreadsheet className="size-4" /> Attendees (Excel)
                </a>
            )}
            {can.approve && state === "PUBLISHED" && (
                <button type="button" onClick={() => open("cancel")} className={cn(SECONDARY_BUTTON, "text-danger-ink hover:bg-danger-soft")}>
                    <CalendarX2 className="size-4" /> Cancel event
                </button>
            )}
            {can.approve && draft && (
                <button type="button" onClick={() => open("publish")} className={PRIMARY_BUTTON}>
                    <Send className="size-4" /> Publish
                </button>
            )}
            {(canEdit || canDelete) && (
                <RowMenu
                    items={[
                        { label: "Edit", icon: Pencil, onSelect: () => open("edit"), hidden: !canEdit },
                        { label: "Delete draft", icon: Trash2, onSelect: () => open("delete"), danger: true, hidden: !canDelete },
                    ]}
                />
            )}
            {message && (
                <p role="status" className="flex w-full items-center gap-2 text-small font-medium text-success-ink">
                    <CheckCircle2 className="size-4" /> {message}
                </p>
            )}

            {/* ---------- Publish ---------- */}
            <ActionDialog open={dialog === "publish"} icon={Send} title="Publish event" confirmLabel="Publish" pending={pending} error={error} onConfirm={() => run(() => publishEvent(e.id), close)} onClose={close}>
                <p>
                    <span className="font-semibold text-ink">{e.title}</span> will show to <span className="font-semibold text-ink">{e.reach} residents</span> ({e.audience.label}). No email is sent.
                </p>
            </ActionDialog>

            {/* ---------- Cancel ---------- */}
            <ActionDialog open={dialog === "cancel"} icon={CalendarX2} title="Cancel event" confirmLabel="Cancel the event" pending={pending} error={error} disabled={reason.trim().length < 5} onConfirm={cancel} onClose={close}>
                <p>
                    {e.going} {e.going === 1 ? "resident is" : "residents are"} going ({e.places} places). Residents keep seeing the event as &quot;Cancelled&quot; with your reason. This can&apos;t be undone.
                </p>
                {e.going > 0 && (e.emailsOn ? <p>Those who are going get an email.</p> : <p className="font-medium text-warning-ink">Emails are switched off (Settings → Email): nobody is told by email.</p>)}
                <Field label="Reason" htmlFor="cancel-reason" required hint="At least 5 characters">
                    <textarea id="cancel-reason" dir="auto" rows={3} maxLength={500} value={reason} onChange={(ev) => setReason(ev.target.value)} className={cn(inputClass, "py-2")} />
                </Field>
            </ActionDialog>

            <ConfirmDialog
                open={dialog === "delete"}
                title="Delete draft"
                message={<>Delete the draft &quot;{e.title}&quot;?</>}
                confirmLabel="Delete"
                pending={pending}
                error={error}
                onConfirm={() => run(() => deleteEvent(e.id), () => router.push("/events"))}
                onClose={close}
            />

            {/* Edit: the same form as New — mounts only while open */}
            {options && (
                <Modal open={dialog === "edit"} onClose={close} className="max-w-3xl" icon={PartyPopper} title="Edit event" description={e.going > 0 ? "Residents already answered — they are not told about changes" : undefined}>
                    {dialog === "edit" && <EventForm options={options} event={e} onCancel={close} onSaved={close} />}
                </Modal>
            )}
        </div>
    );
}
