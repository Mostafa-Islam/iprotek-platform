"use client";
/**
 * File: features/maintenance/work-orders/components/status-dialog.tsx
 * Purpose: Modal body for a status change that needs input first:
 *          - Complete → completion notes (required) + labor hours / cost (only when the
 *            "Include labor costs" setting is on)
 *          - Close / Approve → typed signature name (required when "Require a signature to close" is on)
 *          - Hold / Reopen / Cancel → an optional reason (saved in the timeline); Cancel also says how many
 *            issued parts go back to stock automatically
 *          The API checks the same rules and the flow; its message is shown in the footer.
 */
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import type { WorkOrderSettings } from "@/features/settings/schema";
import { cn } from "@/lib/utils";
import { changeWorkOrderStatus } from "../actions";
import { statusDialogSchema, type StatusDialogValues } from "../schema";
import type { StatusAction } from "../status";

type StatusDialogProps = {
    workOrderId: string;
    action: StatusAction;
    settings: WorkOrderSettings;
    onCancel: () => void;
    onDone: () => void;
    partsToReturn?: number; // lines with parts still issued (Cancel returns them)
};

export default function StatusDialog({ workOrderId, action, settings, onCancel, onDone, partsToReturn = 0 }: StatusDialogProps) {
    const completing = action.to === "COMPLETED";
    const closing = action.to === "CLOSED";
    const withLabor = completing && settings.includeLaborCosts;
    const signatureRequired = closing && settings.requireSignatureOnClose;

    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<StatusDialogValues>({
        resolver: zodResolver(statusDialogSchema),
        defaultValues: { notes: "", laborHours: "", laborCost: "", signatureName: "" },
    });

    const onSubmit = async (v: StatusDialogValues) => {
        // Same checks as the API, so the user sees them next to the field
        if (completing && !v.notes) return setError("notes", { message: "Add completion notes" });
        if (signatureRequired && !v.signatureName) return setError("signatureName", { message: "Type the name of the person signing" });

        const result = await changeWorkOrderStatus(workOrderId, {
            status: action.to,
            notes: v.notes || null,
            signatureName: closing ? v.signatureName || null : null,
            laborHours: withLabor && v.laborHours ? Number(v.laborHours) : null,
            laborCost: withLabor && v.laborCost ? Number(v.laborCost) : null,
        });
        if (!result.ok) return setError("root", { message: result.error });
        onDone();
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col">
            <div className="space-y-5 p-6">
                {/* Cancel: issued parts go back to their stores (the API does it in the same step) */}
                {action.to === "CANCELLED" && partsToReturn > 0 && (
                    <p className="rounded-control border border-warning-line bg-warning-soft px-3 py-2 text-small text-warning-ink">
                        {partsToReturn} part line(s) still issued will be returned to stock automatically.
                    </p>
                )}

                {/* Notes: required to complete, an optional reason otherwise */}
                {!closing && (
                    <Field
                        label={completing ? "Completion notes" : "Reason / note"}
                        htmlFor="notes"
                        required={completing}
                        error={errors.notes?.message}
                        hint={completing ? "What was done — shown on the work order" : "Optional — saved in the activity timeline"}
                    >
                        <textarea id="notes" rows={3} {...register("notes")} aria-invalid={!!errors.notes} className={cn(inputClass, "py-2")} />
                    </Field>
                )}

                {/* Labor (setting "Include labor costs") */}
                {withLabor && (
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Labor hours" htmlFor="laborHours" error={errors.laborHours?.message}>
                            <input id="laborHours" inputMode="decimal" {...register("laborHours")} placeholder="2.5" className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="Labor cost (QAR)" htmlFor="laborCost" error={errors.laborCost?.message}>
                            <input id="laborCost" inputMode="decimal" {...register("laborCost")} placeholder="150.00" className={cn(inputClass, "h-10")} />
                        </Field>
                    </div>
                )}

                {/* Signature (setting "Require a signature to close"); a drawn signature comes later */}
                {closing && (
                    <Field
                        label="Signed by"
                        htmlFor="signatureName"
                        required={signatureRequired}
                        error={errors.signatureName?.message}
                        hint={signatureRequired ? "Typed name of the person accepting the work" : "Optional"}
                    >
                        <input id="signatureName" {...register("signatureName")} aria-invalid={!!errors.signatureName} placeholder="Full name" className={cn(inputClass, "h-10")} />
                    </Field>
                )}
            </div>

            {/* ---------- Footer ---------- */}
            <div className="flex items-center justify-end gap-2 border-t border-border bg-bg/60 px-6 py-4">
                {errors.root && <p role="alert" className="me-auto text-small font-medium text-danger">{errors.root.message}</p>}
                <button type="button" onClick={onCancel} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                    Back
                </button>
                <button
                    type="submit"
                    disabled={isSubmitting}
                    className={cn(
                        "inline-flex h-10 items-center gap-2 rounded-control px-5 font-medium text-white disabled:opacity-60",
                        action.danger ? "bg-danger hover:opacity-90" : "bg-primary-600 hover:bg-primary-700"
                    )}
                >
                    {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                    {action.label}
                </button>
            </div>
        </form>
    );
}
