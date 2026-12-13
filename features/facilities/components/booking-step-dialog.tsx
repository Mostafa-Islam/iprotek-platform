"use client";
/**
 * File: features/facilities/components/booking-step-dialog.tsx
 * Purpose: Modal body for an office step on a booking that takes a short text:
 *          approve → optional note · reject → reason · cancel → reason · completed → optional note · no-show → optional note.
 *          The API checks the flow (and re-checks closures when approving); its message is shown in the footer.
 */
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import { cn } from "@/lib/utils";
import { approveBooking, cancelBooking, completeBooking, markNoShow, rejectBooking } from "../actions";
import { textFormSchema, type TextFormValues } from "../schema";

export type BookingStep = "approve" | "reject" | "cancel" | "complete" | "no-show";

// Texts and the API call of each step
export const STEP: Record<BookingStep, { title: string; label: string; field: string; hint: string; required: boolean; danger?: boolean; run: (id: string, text: string) => ReturnType<typeof approveBooking> }> = {
    approve: { title: "Approve booking", label: "Approve", field: "Note", hint: "Optional — kept in the booking's timeline", required: false, run: approveBooking },
    reject: { title: "Reject booking", label: "Reject", field: "Reason", hint: "Shown to the resident", required: true, danger: true, run: rejectBooking },
    cancel: { title: "Cancel booking", label: "Cancel booking", field: "Reason", hint: "Shown to the resident", required: true, danger: true, run: cancelBooking },
    complete: { title: "Mark completed", label: "Mark completed", field: "Note", hint: "Optional — e.g. the area was left clean", required: false, run: completeBooking },
    "no-show": { title: "Mark no-show", label: "Mark no-show", field: "Note", hint: "Optional — counted in the usage report", required: false, danger: true, run: markNoShow },
};

type BookingStepDialogProps = { step: BookingStep; bookingId: string; summary: string; onClose: () => void };

export default function BookingStepDialog({ step, bookingId, summary, onClose }: BookingStepDialogProps) {
    const s = STEP[step];
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<TextFormValues>({ resolver: zodResolver(textFormSchema(s.required)), defaultValues: { text: "" } });

    const onSubmit = async (v: TextFormValues) => {
        const result = await s.run(bookingId, v.text);
        if (!result.ok) return setError("root", { message: result.error });
        onClose();
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col">
            <div className="space-y-4 p-6">
                <p className="text-small text-ink-2">{summary}</p>
                <Field label={s.field} htmlFor="text" required={s.required} error={errors.text?.message} hint={s.hint}>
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
                    className={cn("inline-flex h-10 items-center gap-2 rounded-control px-5 font-medium text-white disabled:opacity-60", s.danger ? "bg-danger hover:opacity-90" : "bg-primary-600 hover:bg-primary-700")}
                >
                    {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                    {s.label}
                </button>
            </div>
        </form>
    );
}
