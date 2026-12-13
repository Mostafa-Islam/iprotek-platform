"use client";
/**
 * File: features/leasing/components/offer-actions.tsx
 * Purpose: Buttons of the offer page (the approval screen): Edit / Submit (draft), Approve (optional note) / Reject
 *          (reason ≥ 10) — leasing.approve only, Approve hidden for the person who submitted it when four-eyes is on —,
 *          Accept (the prospect said yes), Withdraw (reason), Mark expired (past "valid until", leasing.approve), Delete.
 *          Only what the flow (status.ts) + permissions allow; the API checks again (four-eyes 403, overlaps 409, expiry 409).
 */
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarX2, CheckCircle2, FileSignature, Handshake, Pencil, Send, ThumbsDown, ThumbsUp, Trash2, Undo2, type LucideIcon } from "lucide-react";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Modal from "@/components/ui/modal";
import { cn } from "@/lib/utils";
import { acceptOffer, approveOffer, deleteOffer, expireOffer, rejectOffer, submitOffer, withdrawOffer } from "../actions";
import { REASON_MIN } from "../schema";
import { offerActions } from "../status";
import type { LeasingFormOptions, OfferDetail } from "../types";
import OfferForm from "./offer-form";
import TextStepDialog from "./text-step-dialog";

type Can = { edit: boolean; approve: boolean; create: boolean; delete: boolean; fourEyes: boolean };
type Dialog = "edit" | "approve" | "reject" | "withdraw" | "submit" | "accept" | "expire" | "delete";

// Confirm-only steps: title, message, button, the call
const CONFIRM: Record<"submit" | "accept" | "expire" | "delete", { title: string; message: string; label: string }> = {
    submit: { title: "Submit offer?", message: "It goes to an approver (or straight to approved, by the Leasing settings). The unit is held for these dates from now on.", label: "Submit" },
    accept: { title: "Prospect accepted?", message: "Record that the prospect accepted these terms. Next: create the lease contract.", label: "Accepted" },
    expire: { title: "Mark expired?", message: "The offer is past its “valid until” date. It closes and frees the unit.", label: "Mark expired" },
    delete: { title: "Delete offer?", message: "The offer and its timeline will be deleted.", label: "Delete" },
};

export default function OfferActions({ offer, options, can }: { offer: OfferDetail; options?: LeasingFormOptions; can: Can }) {
    const router = useRouter();
    const [dialog, setDialog] = useState<Dialog | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();
    const show = offerActions({ status: offer.status, expired: offer.expired, submittedByMe: offer.submittedByMe, hasContract: !!offer.contract }, can);
    const deletable = can.delete && !offer.contract && ["DRAFT", "WITHDRAWN", "REJECTED", "EXPIRED"].includes(offer.status);
    const summary = `${offer.code} · ${offer.unitNumber} · ${offer.enquiry.prospectName}`;

    // The confirm-only steps
    const runConfirm = () =>
        startTransition(async () => {
            const result =
                dialog === "submit" ? await submitOffer(offer.id) : dialog === "accept" ? await acceptOffer(offer.id) : dialog === "expire" ? await expireOffer(offer.id) : await deleteOffer(offer.id);
            if (!result.ok) return setError(result.error);
            if (dialog === "delete") return router.push(`/leasing/enquiries/${offer.enquiryId}`);
            setDialog(null);
        });

    const buttons: { id: Dialog; label: string; icon: LucideIcon; show: boolean; main?: boolean; danger?: boolean }[] = [
        { id: "edit", label: "Edit", icon: Pencil, show: show.edit && !!options },
        { id: "submit", label: "Submit for approval", icon: Send, show: show.submit, main: true },
        { id: "approve", label: "Approve", icon: ThumbsUp, show: show.approve, main: true },
        { id: "reject", label: "Reject", icon: ThumbsDown, show: show.reject, danger: true },
        { id: "accept", label: "Prospect accepted", icon: Handshake, show: show.accept, main: true },
        { id: "expire", label: "Mark expired", icon: CalendarX2, show: show.expire },
        { id: "withdraw", label: "Withdraw", icon: Undo2, show: show.withdraw, danger: true },
        { id: "delete", label: "Delete", icon: Trash2, show: deletable, danger: true },
    ];

    return (
        <div className="flex flex-col items-end gap-2">
            <div className="flex flex-wrap justify-end gap-2">
                {buttons
                    .filter((b) => b.show)
                    .map((b) => {
                        const Icon = b.icon;
                        return (
                            <button
                                key={b.id}
                                type="button"
                                onClick={() => {
                                    setError(null);
                                    setDialog(b.id);
                                }}
                                className={cn(
                                    "inline-flex h-9 items-center gap-2 rounded-control px-4 text-small font-medium",
                                    b.main ? "bg-primary-600 text-white hover:bg-primary-700" : "border border-border bg-surface text-ink-2 hover:bg-bg",
                                    b.danger && "text-danger-ink"
                                )}
                            >
                                <Icon className="size-4" />
                                {b.label}
                            </button>
                        );
                    })}
            </div>
            {/* Four-eyes: say why there is no Approve button */}
            {can.approve && can.fourEyes && offer.status === "PENDING_APPROVAL" && offer.submittedByMe && (
                <p className="text-caption text-ink-3">You submitted this offer — another approver must approve it.</p>
            )}
            {show.contract && (
                <p className="flex items-center gap-1.5 text-caption font-medium text-success-ink">
                    <CheckCircle2 className="size-4" />
                    Accepted — create the lease contract next (Contracts).
                </p>
            )}

            {/* ---------- Dialogs ---------- */}
            {dialog === "edit" && options && (
                <Modal open onClose={() => setDialog(null)} className="max-w-3xl" icon={FileSignature} title={`Edit ${offer.code}`}>
                    <OfferForm enquiryId={offer.enquiryId} buildingId={offer.buildingId} options={options} offer={offer} onCancel={() => setDialog(null)} onSaved={() => setDialog(null)} />
                </Modal>
            )}
            {(dialog === "approve" || dialog === "reject" || dialog === "withdraw") && (
                <Modal open onClose={() => setDialog(null)} className="max-w-lg" title={dialog === "approve" ? "Approve offer" : dialog === "reject" ? "Reject offer" : "Withdraw offer"} description={summary}>
                    <TextStepDialog
                        summary={dialog === "approve" ? "The leasing team can now send these terms to the prospect." : "The offer closes and frees the unit."}
                        field={dialog === "approve" ? "Note" : "Reason"}
                        hint={dialog === "approve" ? "Optional — kept in the timeline and the audit log" : "Kept in the timeline and the audit log"}
                        min={dialog === "approve" ? 0 : REASON_MIN}
                        confirmLabel={dialog === "approve" ? "Approve" : dialog === "reject" ? "Reject" : "Withdraw"}
                        danger={dialog !== "approve"}
                        run={(text) => (dialog === "approve" ? approveOffer(offer.id, text) : dialog === "reject" ? rejectOffer(offer.id, text) : withdrawOffer(offer.id, text))}
                        onClose={() => setDialog(null)}
                    />
                </Modal>
            )}
            {(dialog === "submit" || dialog === "accept" || dialog === "expire" || dialog === "delete") && (
                <ConfirmDialog
                    open
                    title={CONFIRM[dialog].title}
                    message={CONFIRM[dialog].message}
                    confirmLabel={CONFIRM[dialog].label}
                    pending={pending}
                    error={error}
                    onConfirm={runConfirm}
                    onClose={() => {
                        setDialog(null);
                        setError(null);
                    }}
                />
            )}
        </div>
    );
}
