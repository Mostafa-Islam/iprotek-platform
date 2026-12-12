"use client";
/**
 * File: features/maintenance/dlp-periods/components/dlp-period-row-actions.tsx
 * Purpose: "⋯" menu for one DLP period: open, edit (ACTIVE), defects (list filtered by the period), close (final certificate /
 *          retention released — the API refuses while defects are open, 409), activate again, delete (no defects, 409).
 *          Used on the list rows and on the period page (variant "buttons" = the same actions as header buttons).
 */
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Bug, Eye, Loader2, Lock, Pencil, RotateCcw, ShieldCheck, Trash2 } from "lucide-react";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Field, { inputClass } from "@/components/ui/form/field";
import Modal from "@/components/ui/modal";
import RowMenu from "@/components/ui/row-menu";
import { cn } from "@/lib/utils";
import { activateDlpPeriod, closeDlpPeriod, deleteDlpPeriod } from "../actions";
import { closePeriodFormSchema, type ClosePeriodFormValues } from "../schema";
import type { DlpPeriod, DlpPeriodFormOptions, DlpPeriodPermissions } from "../types";
import DlpPeriodForm from "./dlp-period-form";

type DlpPeriodRowActionsProps = {
    period: DlpPeriod;
    options?: DlpPeriodFormOptions; // Edit form lists (only for users who may edit)
    can: DlpPeriodPermissions;
    showDefects: boolean; // defects.view
    afterDelete?: string; // the period page → back to the list
};

export default function DlpPeriodRowActions({ period, options, can, showDefects, afterDelete }: DlpPeriodRowActionsProps) {
    const router = useRouter();
    const [dialog, setDialog] = useState<"edit" | "close" | "delete" | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    const active = period.status === "ACTIVE";

    // Runs a Server Action inside a transition; shows the API error if it fails
    const run = (action: () => Promise<{ ok: true } | { ok: false; error: string }>, then?: () => void) =>
        startTransition(async () => {
            const result = await action();
            if (!result.ok) return setError(result.error);
            setDialog(null);
            then?.();
        });

    const open = (kind: "edit" | "close" | "delete") => {
        setError(null);
        setDialog(kind);
    };

    return (
        <>
            <RowMenu
                items={[
                    { label: "Open", icon: Eye, onSelect: () => router.push(`/dlp-periods/${period.id}`), hidden: !!afterDelete },
                    { label: "Edit", icon: Pencil, onSelect: () => open("edit"), hidden: !can.edit || !active || !options },
                    { label: "Defects", icon: Bug, onSelect: () => router.push(`/defects?dlpPeriodId=${period.id}`), hidden: !showDefects },
                    { label: "Close period", icon: Lock, onSelect: () => open("close"), hidden: !can.edit || !active },
                    { label: "Activate again", icon: RotateCcw, onSelect: () => run(() => activateDlpPeriod(period.id)), hidden: !can.edit || active },
                    { label: "Delete", icon: Trash2, onSelect: () => open("delete"), danger: true, hidden: !can.delete },
                ]}
            />

            {/* Error from an action without a popup (activate) */}
            {error && !dialog && (
                <p role="alert" className="fixed end-6 bottom-6 z-50 rounded-control border border-danger-line bg-danger-soft px-4 py-3 text-small font-medium text-danger-ink shadow-pop">
                    {error}
                    <button type="button" onClick={() => setError(null)} className="ms-3 underline">
                        Close
                    </button>
                </p>
            )}

            <ConfirmDialog
                open={dialog === "delete"}
                title="Delete DLP period"
                message={
                    <>
                        Delete <span className="font-semibold text-ink">{period.code}</span> ({period.buildingCode}, {period.vendorName})? A period with defects can&apos;t be deleted — close it instead.
                    </>
                }
                confirmLabel="Delete"
                pending={pending}
                error={error}
                onConfirm={() => run(() => deleteDlpPeriod(period.id), () => afterDelete && router.push(afterDelete))}
                onClose={() => setDialog(null)}
            />

            {/* Close with an optional note */}
            <Modal open={dialog === "close"} onClose={() => setDialog(null)} className="max-w-lg" icon={Lock} title="Close DLP period" description={`${period.code} · ${period.vendorName}`}>
                {dialog === "close" && <CloseForm period={period} onCancel={() => setDialog(null)} onDone={() => setDialog(null)} />}
            </Modal>

            {/* Edit: the same form as Add — mounts only while open */}
            {options && (
                <Modal open={dialog === "edit"} onClose={() => setDialog(null)} className="max-w-3xl" icon={ShieldCheck} title="Edit DLP Period" description={period.code}>
                    {dialog === "edit" && <DlpPeriodForm options={options} period={period} onCancel={() => setDialog(null)} onSaved={() => setDialog(null)} />}
                </Modal>
            )}
        </>
    );
}

// Close dialog body: what closing means + an optional note
function CloseForm({ period, onCancel, onDone }: { period: DlpPeriod; onCancel: () => void; onDone: () => void }) {
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<ClosePeriodFormValues>({ resolver: zodResolver(closePeriodFormSchema), defaultValues: { note: "" } });

    const onSubmit = async (v: ClosePeriodFormValues) => {
        const result = await closeDlpPeriod(period.id, v.note);
        if (!result.ok) return setError("root", { message: result.error });
        onDone();
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col">
            <div className="space-y-4 p-6">
                <p className="text-small text-ink-2">
                    Close it when the final certificate is issued or the retention is released. New defects in this place will no longer be covered by it.
                    {period.openDefects > 0 && <span className="mt-2 block font-medium text-danger-ink">{period.openDefects} defect(s) are still open — close, convert or cancel them first.</span>}
                </p>
                <Field label="Note" htmlFor="note" error={errors.note?.message} hint="e.g. Final certificate FC-2027-03, retention released">
                    <textarea id="note" rows={3} {...register("note")} className={cn(inputClass, "py-2")} />
                </Field>
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-border bg-bg/60 px-6 py-4">
                {errors.root && <p role="alert" className="me-auto text-small font-medium text-danger">{errors.root.message}</p>}
                <button type="button" onClick={onCancel} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                    Back
                </button>
                <button type="submit" disabled={isSubmitting} className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60">
                    {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                    Close Period
                </button>
            </div>
        </form>
    );
}
