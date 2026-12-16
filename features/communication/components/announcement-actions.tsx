"use client";
/**
 * File: features/communication/components/announcement-actions.tsx
 * Purpose: Actions of one announcement (Step 42): edit, publish, archive (final), delete (drafts only). "⋯" on the list rows; on its page
 *          ("detail") the next step is a button too. A published one needs the approve permission to be changed (like the API).
 */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Archive, Eye, Megaphone, Pencil, Send, Trash2 } from "lucide-react";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Modal from "@/components/ui/modal";
import RowMenu from "@/components/ui/row-menu";
import { archiveAnnouncement, deleteAnnouncement, publishAnnouncement } from "../actions";
import type { Announcement, Can, FormOptions } from "../types";
import { useAction } from "../use-action";
import AnnouncementForm from "./announcement-form";
import { ActionDialog, PRIMARY_BUTTON } from "./parts";

type AnnouncementActionsProps = { announcement: Announcement; can: Can; options?: FormOptions; detail?: boolean };

export default function AnnouncementActions({ announcement: a, can, options, detail }: AnnouncementActionsProps) {
    const router = useRouter();
    const [dialog, setDialog] = useState<"edit" | "publish" | "archive" | "delete" | null>(null);
    const { pending, error, setError, run } = useAction();
    const open = (next: typeof dialog) => (setError(null), setDialog(next));
    const close = () => setDialog(null);

    const draft = a.state === "DRAFT";
    const canEdit = can.edit && !!options && a.state !== "ARCHIVED" && (draft || can.approve);
    const canPublish = can.approve && draft;
    const canArchive = can.approve && !draft && a.state !== "ARCHIVED";
    const canDelete = can.delete && draft;

    return (
        <div className="flex items-center gap-2">
            {detail && canPublish && (
                <button type="button" onClick={() => open("publish")} className={PRIMARY_BUTTON}>
                    <Send className="size-4" /> Publish
                </button>
            )}
            {(!detail || canEdit || canArchive || canDelete) && (
                <RowMenu
                    items={[
                        { label: "Open", icon: Eye, onSelect: () => router.push(`/announcements/${a.id}`), hidden: detail },
                        { label: "Edit", icon: Pencil, onSelect: () => open("edit"), hidden: !canEdit },
                        { label: "Publish", icon: Send, onSelect: () => open("publish"), hidden: !canPublish },
                        { label: "Archive", icon: Archive, onSelect: () => open("archive"), hidden: !canArchive },
                        { label: "Delete draft", icon: Trash2, onSelect: () => open("delete"), danger: true, hidden: !canDelete },
                    ]}
                />
            )}

            <ActionDialog open={dialog === "publish"} icon={Send} title="Publish announcement" confirmLabel="Publish" pending={pending} error={error} onConfirm={() => run(() => publishAnnouncement(a.id), close)} onClose={close}>
                <p>
                    <span className="font-semibold text-ink">{a.title}</span> will show on the home page of <span className="font-semibold text-ink">{a.reach} residents</span> ({a.audience.label}).
                </p>
                <p>New residents of these places see it too. No email is sent.</p>
            </ActionDialog>

            <ConfirmDialog
                open={dialog === "archive"}
                title="Archive announcement"
                message={<>Residents won&apos;t see &quot;{a.title}&quot; any more. It stays here with its read count, but it can&apos;t be published again.</>}
                confirmLabel="Archive"
                pending={pending}
                error={error}
                onConfirm={() => run(() => archiveAnnouncement(a.id), close)}
                onClose={close}
            />
            <ConfirmDialog
                open={dialog === "delete"}
                title="Delete draft"
                message={<>Delete the draft &quot;{a.title}&quot;?</>}
                confirmLabel="Delete"
                pending={pending}
                error={error}
                onConfirm={() => run(() => deleteAnnouncement(a.id), () => (detail ? router.push("/announcements") : close()))}
                onClose={close}
            />

            {/* Edit: the same form as New — mounts only while open */}
            {options && (
                <Modal open={dialog === "edit"} onClose={close} className="max-w-3xl" icon={Megaphone} title="Edit announcement">
                    {dialog === "edit" && <AnnouncementForm options={options} announcement={a} onCancel={close} onSaved={close} />}
                </Modal>
            )}
        </div>
    );
}
