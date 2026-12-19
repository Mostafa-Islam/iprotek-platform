"use client";
/**
 * File: components/ui/confirm-dialog.tsx
 * Purpose: "Are you sure?" popup for risky actions (delete, deactivate).
 *          Shows a spinner while the action runs and the API error if it fails.
 */
import { Loader2, TriangleAlert } from "lucide-react";
import Modal from "./modal";
import { useLocale } from "@/i18n/provider";
import { Tx } from "@/i18n/tx";

type ConfirmDialogProps = {
    open: boolean;
    title: string;
    message: React.ReactNode;
    confirmLabel: string;     // e.g. "Delete"
    pending?: boolean;        // action running → button disabled + spinner
    error?: string | null;    // error from the API
    onConfirm: () => void;
    onClose: () => void;
};

export default function ConfirmDialog({ open, title, message, confirmLabel, pending, error, onConfirm, onClose }: ConfirmDialogProps) {
    const locale = useLocale();
    return (
        <Modal open={open} onClose={onClose} className="max-w-md" icon={TriangleAlert} title={title}>
            <div className="space-y-4 p-6">
                <div className="text-small text-ink-2"><Tx>{message}</Tx></div>

                {/* API error, e.g. "This role is used by 2 admins" */}
                {error && (
                    <p role="alert" className="rounded-control border border-danger-line bg-danger-soft px-3 py-2 text-small font-medium text-danger-ink">
                        <Tx>{error}</Tx>
                    </p>
                )}

                <div className="flex justify-end gap-2">
                    <button type="button" onClick={onClose} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                        {/* "Back" in Arabic: "Cancel" next to "Cancel booking" would be the same word twice */}
                        <Tx>{locale === "ar" ? "Back" : "Cancel"}</Tx>
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={pending}
                        className="inline-flex h-10 items-center gap-2 rounded-control bg-danger px-5 font-medium text-white hover:bg-danger/90 disabled:opacity-60"
                    >
                        {pending && <Loader2 className="size-4 animate-spin" />}
                        <Tx>{confirmLabel}</Tx>
                    </button>
                </div>
            </div>
        </Modal>
    );
}