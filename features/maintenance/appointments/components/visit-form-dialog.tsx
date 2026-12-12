"use client";
/**
 * File: features/maintenance/appointments/components/visit-form-dialog.tsx
 * Purpose: Modal body to book a tenant visit (Step 35):
 *          - "new" (a work order without an open visit): contact (current residents of the unit) + office notes, and
 *            a time now or later ("Book a time now" off → the visit waits in "To book")
 *          - "schedule" (an open visit): book its time, or move it (reschedule — optional reason)
 *          Date + start / end in the company time zone (15-minute steps); "Agreed with the resident by phone" saves it
 *          CONFIRMED, else PROPOSED (the resident confirms in "My appointments").
 *          A clash with another visit of the same technician comes back from the API as "Visit clash: …" → a warning
 *          box with "Save anyway" (sends allowClash: true; the API writes it in the audit row).
 */
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, TriangleAlert } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import { useTimeZone } from "@/lib/time-zone";
import { cn } from "@/lib/utils";
import { createAppointment, scheduleAppointment } from "../actions";
import { visitFormSchema, type VisitFormValues } from "../schema";
import type { Appointment, VisitContact } from "../types";
import { addHours, clashText, isClash, timeOptions, windowParts } from "../window";

// Resident types → short labels in the contact list
const TYPE_LABEL: Record<string, string> = { owner: "Unit Owner", member: "Unit Member", master_tenant: "Master Tenant", tenant_member: "Tenant Member" };

type VisitFormDialogProps =
    | { mode: "new"; workOrderId: string; contacts: VisitContact[]; defaultContactId?: string; onClose: () => void }
    | { mode: "schedule"; appointment: Appointment; onClose: () => void };

export default function VisitFormDialog(props: VisitFormDialogProps) {
    const tz = useTimeZone();
    const isNew = props.mode === "new";
    const current = props.mode === "schedule" ? props.appointment : undefined;
    const reschedule = !!current?.startsAt;
    const [withTime, setWithTime] = useState(true); // "new" only: book a time now or later
    const [clash, setClash] = useState<string | null>(null); // the API's clash sentence → "Save anyway"

    // Defaults: the current window when rescheduling, else tomorrow 09:00–11:00 (company time zone)
    // (worked out once when the dialog opens — a lazy initial state, not on every render)
    const [tomorrow] = useState(() => {
        const iso = new Date(Date.now() + 86_400_000).toISOString();
        return windowParts(iso, iso, tz).date;
    });
    const start = current?.startsAt && current.endsAt ? windowParts(current.startsAt, current.endsAt, tz) : { date: tomorrow, start: "09:00", end: "11:00" };
    const times = timeOptions();

    const {
        register,
        handleSubmit,
        setError,
        control,
        setValue,
        getValues,
        formState: { errors, isSubmitting },
    } = useForm<VisitFormValues>({
        resolver: zodResolver(visitFormSchema),
        defaultValues: {
            ...start,
            confirmed: false,
            note: "",
            contactResidentId: isNew ? (props.defaultContactId ?? props.contacts[0]?.residentId ?? "") : "",
            notes: "",
        },
    });

    // Saves; allowClash = the user saw the clash warning and chose "Save anyway"
    const save = async (v: VisitFormValues, allowClash: boolean) => {
        const window = { date: v.date, start: v.start, end: v.end, confirmed: v.confirmed, allowClash };
        const result =
            props.mode === "new"
                ? await createAppointment(props.workOrderId, { contactResidentId: v.contactResidentId || null, notes: v.notes || null, ...(withTime ? window : {}) })
                : await scheduleAppointment(props.appointment.id, { ...window, note: v.note || null });
        if (!result.ok) {
            if (isClash(result.error)) return setClash(clashText(result.error));
            return setError("root", { message: result.error });
        }
        props.onClose();
    };

    // "Book later" skips the time fields' rules (they keep valid defaults)
    const onSubmit = (v: VisitFormValues) => save(v, false);
    const startValue = useWatch({ control, name: "start" }); // the "To" list starts after it

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col">
            <div className="space-y-5 overflow-y-auto p-6">
                {/* ---------- New visit: contact + notes ---------- */}
                {props.mode === "new" && (
                    <>
                        <Field label="Contact" htmlFor="contactResidentId" required hint="A current resident of the unit — the Master Tenant is suggested first">
                            <select id="contactResidentId" {...register("contactResidentId")} className={cn(inputClass, "h-10")}>
                                {props.contacts.map((c) => (
                                    <option key={c.residentId} value={c.residentId}>
                                        {c.name} — {TYPE_LABEL[c.type] ?? c.type}
                                        {c.phone ? ` · ${c.phone}` : ""}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <label className="flex items-center gap-2 text-small font-medium text-ink-2">
                            <input type="checkbox" checked={withTime} onChange={(e) => setWithTime(e.target.checked)} className="size-4 accent-primary-600" />
                            Book a time now
                            <span className="font-normal text-ink-3">(off = the visit waits in “To book”)</span>
                        </label>
                    </>
                )}

                {/* ---------- Date + window (company time zone) ---------- */}
                {(!isNew || withTime) && (
                    <>
                        <div className="grid gap-4 sm:grid-cols-3">
                            <Field label="Date" htmlFor="date" required error={errors.date?.message}>
                                <input id="date" type="date" {...register("date")} aria-invalid={!!errors.date} className={cn(inputClass, "h-10")} />
                            </Field>
                            <Field label="From" htmlFor="start" required error={errors.start?.message}>
                                <select
                                    id="start"
                                    {...register("start", {
                                        // Moving the start keeps a 2-hour window when the end would fall before it
                                        onChange: (e) => getValues("end") <= e.target.value && setValue("end", addHours(e.target.value, 2)),
                                    })}
                                    className={cn(inputClass, "h-10")}
                                >
                                    {times.map((t) => (
                                        <option key={t} value={t}>{t}</option>
                                    ))}
                                </select>
                            </Field>
                            <Field label="To" htmlFor="end" required error={errors.end?.message}>
                                <select id="end" {...register("end")} aria-invalid={!!errors.end} className={cn(inputClass, "h-10")}>
                                    {times.filter((t) => t > startValue).map((t) => (
                                        <option key={t} value={t}>{t}</option>
                                    ))}
                                </select>
                            </Field>
                        </div>
                        <label className="flex items-center gap-2 text-small font-medium text-ink-2">
                            <input type="checkbox" {...register("confirmed")} className="size-4 accent-primary-600" />
                            Agreed with the resident by phone
                            <span className="font-normal text-ink-3">(off = proposed; the resident confirms in the portal)</span>
                        </label>
                    </>
                )}

                {/* Reschedule: why it moved (timeline + history) */}
                {reschedule && (
                    <Field label="Reason for the change" htmlFor="note" hint="Optional — e.g. “resident travelling”">
                        <input id="note" {...register("note")} className={cn(inputClass, "h-10")} />
                    </Field>
                )}

                {props.mode === "new" && (
                    <Field label="Office notes" htmlFor="notes" hint="Not shown to the resident — e.g. “call after 4 pm”">
                        <textarea id="notes" rows={2} {...register("notes")} className={cn(inputClass, "py-2")} />
                    </Field>
                )}

                {/* ---------- Clash warning → "Save anyway" ---------- */}
                {clash && (
                    <div role="alert" className="flex gap-3 rounded-control border border-warning-line bg-warning-soft px-4 py-3 text-small text-warning-ink">
                        <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                        <div className="space-y-2">
                            <p>
                                <b>Same technician, same time:</b> {clash}.
                            </p>
                            <button
                                type="button"
                                disabled={isSubmitting}
                                onClick={handleSubmit((v) => save(v, true))}
                                className="inline-flex h-8 items-center gap-2 rounded-control border border-warning-line bg-surface px-3 font-medium hover:bg-bg disabled:opacity-60"
                            >
                                {isSubmitting && <Loader2 className="size-3.5 animate-spin" />}
                                Save anyway
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* ---------- Footer ---------- */}
            <div className="flex items-center justify-end gap-2 border-t border-border bg-bg/60 px-6 py-4">
                {errors.root && <p role="alert" className="me-auto text-small font-medium text-danger">{errors.root.message}</p>}
                <button type="button" onClick={props.onClose} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                    Back
                </button>
                <button type="submit" disabled={isSubmitting} className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60">
                    {isSubmitting && !clash && <Loader2 className="size-4 animate-spin" />}
                    {isNew ? (withTime ? "Book visit" : "Add to “To book”") : reschedule ? "Move visit" : "Book time"}
                </button>
            </div>
        </form>
    );
}
