"use client";
/**
 * File: features/maintenance/appointments/components/visit-details-dialog.tsx
 * Purpose: Modal body to change an open visit's contact (a current resident of the unit — the API refuses anyone else)
 *          and its office notes (never shown to the resident).
 */
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import { cn } from "@/lib/utils";
import { updateAppointment } from "../actions";
import { visitDetailsFormSchema, type VisitDetailsFormValues } from "../schema";
import type { Appointment, VisitContact } from "../types";

type VisitDetailsDialogProps = { appointment: Appointment; contacts: VisitContact[]; onClose: () => void };

export default function VisitDetailsDialog({ appointment, contacts, onClose }: VisitDetailsDialogProps) {
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<VisitDetailsFormValues>({
        resolver: zodResolver(visitDetailsFormSchema),
        defaultValues: { contactResidentId: appointment.contactResidentId ?? "", notes: appointment.notes ?? "" },
    });

    const onSubmit = async (v: VisitDetailsFormValues) => {
        const result = await updateAppointment(appointment.id, { contactResidentId: v.contactResidentId || null, notes: v.notes || null });
        if (!result.ok) return setError("root", { message: result.error });
        onClose();
    };

    // The current contact may have moved out: keep them visible in the list so the select shows who it is
    const missing = appointment.contactResidentId && !contacts.some((c) => c.residentId === appointment.contactResidentId);

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col">
            <div className="space-y-5 p-6">
                <Field label="Contact" htmlFor="contactResidentId" hint="A current resident of the unit">
                    <select id="contactResidentId" {...register("contactResidentId")} className={cn(inputClass, "h-10")}>
                        {missing && <option value={appointment.contactResidentId}>{appointment.contactName} (moved out)</option>}
                        {contacts.map((c) => (
                            <option key={c.residentId} value={c.residentId}>
                                {c.name}
                                {c.phone ? ` · ${c.phone}` : ""}
                            </option>
                        ))}
                    </select>
                </Field>
                <Field label="Office notes" htmlFor="notes" hint="Not shown to the resident">
                    <textarea id="notes" rows={3} {...register("notes")} className={cn(inputClass, "py-2")} />
                </Field>
            </div>

            {/* ---------- Footer ---------- */}
            <div className="flex items-center justify-end gap-2 border-t border-border bg-bg/60 px-6 py-4">
                {errors.root && <p role="alert" className="me-auto text-small font-medium text-danger">{errors.root.message}</p>}
                <button type="button" onClick={onClose} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                    Back
                </button>
                <button type="submit" disabled={isSubmitting} className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60">
                    {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                    Save Changes
                </button>
            </div>
        </form>
    );
}
