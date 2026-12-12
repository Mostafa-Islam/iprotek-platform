"use client";
/**
 * File: features/maintenance/appointments/components/visit-reason-dialog.tsx
 * Purpose: Modal body for a visit step that takes a short text:
 *          - confirm (by phone) → optional note        - done → optional note
 *          - no access → reason (required): a new visit to book is created; an IN_PROGRESS work order goes on hold
 *          - cancel → reason (required)
 *          The API checks the flow and the visit day; its message is shown in the footer.
 */
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import { cn } from "@/lib/utils";
import { cancelAppointment, confirmAppointment, markAppointmentDone, markNoAccess } from "../actions";
import { reasonFormSchema, type ReasonFormValues } from "../schema";
import type { Appointment } from "../types";

export type ReasonKind = "confirm" | "done" | "no-access" | "cancel";

// Texts and the API call of each kind
const KIND: Record<ReasonKind, { label: string; field: string; hint: string; required: boolean; danger?: boolean; run: (id: string, text: string) => ReturnType<typeof markNoAccess> }> = {
    confirm: { label: "Confirm visit", field: "Note", hint: "Optional — e.g. “confirmed with Fatima by phone”", required: false, run: confirmAppointment },
    done: { label: "Mark done", field: "Note", hint: "Optional", required: false, run: markAppointmentDone },
    "no-access": { label: "No access", field: "Reason", hint: "What happened — shown on the work order", required: true, danger: true, run: markNoAccess },
    cancel: { label: "Cancel visit", field: "Reason", hint: "Why the visit is no longer needed", required: true, danger: true, run: cancelAppointment },
};

type VisitReasonDialogProps = { kind: ReasonKind; appointment: Appointment; onClose: () => void };

export default function VisitReasonDialog({ kind, appointment, onClose }: VisitReasonDialogProps) {
    const k = KIND[kind];
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<ReasonFormValues>({ resolver: zodResolver(reasonFormSchema(k.required)), defaultValues: { text: "" } });

    const onSubmit = async (v: ReasonFormValues) => {
        const result = await k.run(appointment.id, v.text);
        if (!result.ok) return setError("root", { message: result.error });
        onClose();
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col">
            <div className="space-y-4 p-6">
                {/* No access: what happens next */}
                {kind === "no-access" && (
                    <p className="rounded-control border border-warning-line bg-warning-soft px-3 py-2 text-small text-warning-ink">
                        A new visit to book is created for the same resident.
                        {appointment.workOrderStatus === "IN_PROGRESS" ? " The work order goes On Hold with this reason." : " The work order keeps its status."}
                    </p>
                )}
                <Field label={k.field} htmlFor="text" required={k.required} error={errors.text?.message} hint={k.hint}>
                    <textarea id="text" rows={3} {...register("text")} aria-invalid={!!errors.text} className={cn(inputClass, "py-2")} />
                </Field>
            </div>

            {/* ---------- Footer ---------- */}
            <div className="flex items-center justify-end gap-2 border-t border-border bg-bg/60 px-6 py-4">
                {errors.root && <p role="alert" className="me-auto text-small font-medium text-danger">{errors.root.message}</p>}
                <button type="button" onClick={onClose} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                    Back
                </button>
                <button
                    type="submit"
                    disabled={isSubmitting}
                    className={cn("inline-flex h-10 items-center gap-2 rounded-control px-5 font-medium text-white disabled:opacity-60", k.danger ? "bg-danger hover:opacity-90" : "bg-primary-600 hover:bg-primary-700")}
                >
                    {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                    {k.label}
                </button>
            </div>
        </form>
    );
}
