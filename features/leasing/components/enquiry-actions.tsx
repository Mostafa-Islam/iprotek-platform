"use client";
/**
 * File: features/leasing/components/enquiry-actions.tsx
 * Purpose: Header buttons of the enquiry page: Edit (open enquiries, leasing.edit), "Back to viewing" (Offered → Viewing),
 *          Mark lost (reason ≥ 5, leasing.edit) and Delete (no offers, leasing.delete). Only the moves the flow allows
 *          (status.ts, same table as the API); the API checks again (e.g. "Offer OFR-… is still open").
 */
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarCheck, Pencil, Trash2, UserRoundSearch, XCircle } from "lucide-react";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Modal from "@/components/ui/modal";
import { deleteEnquiry, setEnquiryStatus } from "../actions";
import { canMoveEnquiry, OPEN_ENQUIRY_STATUSES } from "../status";
import type { EnquiryDetail, LeasingFormOptions } from "../types";
import EnquiryForm from "./enquiry-form";
import TextStepDialog from "./text-step-dialog";

type EnquiryActionsProps = { enquiry: EnquiryDetail; options?: LeasingFormOptions; canEdit: boolean; canDelete: boolean };

export default function EnquiryActions({ enquiry, options, canEdit, canDelete }: EnquiryActionsProps) {
    const router = useRouter();
    const [dialog, setDialog] = useState<"edit" | "lost" | "delete" | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();
    const open = OPEN_ENQUIRY_STATUSES.includes(enquiry.status);

    // "Back to viewing" (an offer was refused, they still look) — no text needed
    const backToViewing = () =>
        startTransition(async () => {
            const result = await setEnquiryStatus(enquiry.id, "VIEWING");
            if (!result.ok) setError(result.error);
        });

    const remove = () =>
        startTransition(async () => {
            const result = await deleteEnquiry(enquiry.id);
            if (!result.ok) return setError(result.error);
            router.push("/leasing");
        });

    const secondary = "inline-flex h-9 items-center gap-2 rounded-control border border-border bg-surface px-4 text-small font-medium text-ink-2 hover:bg-bg";

    return (
        <div className="flex flex-col items-end gap-2">
            <div className="flex flex-wrap gap-2">
                {canEdit && open && options && (
                    <button type="button" onClick={() => setDialog("edit")} className={secondary}>
                        <Pencil className="size-4" />
                        Edit
                    </button>
                )}
                {canEdit && enquiry.status === "OFFERED" && canMoveEnquiry(enquiry.status, "VIEWING") && (
                    <button type="button" disabled={pending} onClick={backToViewing} className={secondary}>
                        <CalendarCheck className="size-4" />
                        Back to viewing
                    </button>
                )}
                {canEdit && canMoveEnquiry(enquiry.status, "LOST") && (
                    <button type="button" onClick={() => setDialog("lost")} className={`${secondary} text-danger-ink`}>
                        <XCircle className="size-4" />
                        Mark lost
                    </button>
                )}
                {canDelete && enquiry.offerCount === 0 && (
                    <button type="button" onClick={() => setDialog("delete")} className={`${secondary} text-danger-ink`}>
                        <Trash2 className="size-4" />
                        Delete
                    </button>
                )}
            </div>
            {error && !dialog && <p role="alert" className="text-small font-medium text-danger">{error}</p>}

            {/* ---------- Dialogs ---------- */}
            {dialog === "edit" && options && (
                <Modal open onClose={() => setDialog(null)} className="max-w-3xl" icon={UserRoundSearch} title={`Edit ${enquiry.code}`}>
                    <EnquiryForm options={options} enquiry={enquiry} onCancel={() => setDialog(null)} onSaved={() => setDialog(null)} />
                </Modal>
            )}
            {dialog === "lost" && (
                <Modal open onClose={() => setDialog(null)} className="max-w-lg" title="Mark enquiry lost" description={`${enquiry.code} · ${enquiry.prospectName}`}>
                    <TextStepDialog
                        summary="The enquiry closes. Write why — it helps the conversion report."
                        field="Reason"
                        hint="e.g. took another building, budget too low"
                        min={5}
                        confirmLabel="Mark lost"
                        danger
                        run={(reason) => setEnquiryStatus(enquiry.id, "LOST", reason)}
                        onClose={() => setDialog(null)}
                    />
                </Modal>
            )}
            <ConfirmDialog
                open={dialog === "delete"}
                title="Delete enquiry?"
                message={`${enquiry.code} (${enquiry.prospectName}) and its viewings will be deleted.`}
                confirmLabel="Delete"
                pending={pending}
                error={error}
                onConfirm={remove}
                onClose={() => {
                    setDialog(null);
                    setError(null);
                }}
            />
        </div>
    );
}
