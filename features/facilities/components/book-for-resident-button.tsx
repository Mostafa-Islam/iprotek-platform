"use client";
/**
 * File: features/facilities/components/book-for-resident-button.tsx
 * Purpose: "Book for a resident" (facilities.create): the office books a facility for a CURRENT resident of its building
 *          (confirmed at once). Facility (or fixed when opened from a facility page), resident (only those living in that
 *          building), date + start / end (15-minute steps, company time zone), guests, notes for the resident and office
 *          notes. Users who approve bookings may tick "Override the booking rules" (notice, days ahead, limits) with a
 *          reason — capacity, closures and blocked units are never overridden. The API checks everything again.
 *          "defaultOpen" (from "?new=1", the dashboard quick action) opens the dialog at once; closing removes it from the URL.
 */
import { useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarPlus, CheckCircle2, Loader2, ShieldAlert } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import Modal from "@/components/ui/modal";
import { useOpenFromUrl } from "@/lib/use-open-from-url";
import { cn } from "@/lib/utils";
import { createBookingForResident } from "../actions";
import { toOfficeBookingPayload } from "../payload";
import { officeBookingFormSchema, type OfficeBookingFormValues } from "../schema";
import { hoursText, timeSteps } from "../slots";
import { capacityText, durationText } from "../tones";
import type { BookingFormOptions } from "../types";

type BookForResidentButtonProps = {
    options: BookingFormOptions;
    facilityId?: string; // opened from a facility page → fixed
    today: string; // company today (the date's default)
    defaultOpen?: boolean; // "?new=1"
};

const STARTS = timeSteps();
const ENDS = timeSteps(true);

export default function BookForResidentButton({ options, facilityId, today, defaultOpen = false }: BookForResidentButtonProps) {
    const { open, show, close } = useOpenFromUrl(defaultOpen);
    const [message, setMessage] = useState<string | null>(null);

    // Hide the message after 4 seconds
    useEffect(() => {
        if (!message) return;
        const timer = setTimeout(() => setMessage(null), 4000);
        return () => clearTimeout(timer);
    }, [message]);

    return (
        <>
            <button type="button" onClick={show} className="inline-flex h-9 items-center gap-2 rounded-control bg-primary-600 px-4 font-medium text-white hover:bg-primary-700">
                <CalendarPlus className="size-4" />
                Book for a resident
            </button>

            <Modal open={open} onClose={close} className="max-w-2xl" icon={CalendarPlus} title="Book for a resident" description="Confirmed at once — the resident sees it in My Bookings">
                {open && (
                    <BookingForm
                        options={options}
                        facilityId={facilityId}
                        today={today}
                        onCancel={close}
                        onSaved={(text) => {
                            close();
                            setMessage(text);
                        }}
                    />
                )}
            </Modal>

            {message && (
                <div role="status" className="fixed end-6 bottom-6 z-50 flex items-center gap-2 rounded-control border border-success-line bg-success-soft px-4 py-3 text-small font-medium text-success-ink shadow-pop">
                    <CheckCircle2 className="size-4" />
                    {message}
                </div>
            )}
        </>
    );
}

function BookingForm({ options, facilityId, today, onCancel, onSaved }: Omit<BookForResidentButtonProps, "defaultOpen"> & { onCancel: () => void; onSaved: (text: string) => void }) {
    const {
        register,
        control,
        handleSubmit,
        setValue,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<OfficeBookingFormValues>({
        resolver: zodResolver(officeBookingFormSchema),
        mode: "onTouched",
        defaultValues: { facilityId: facilityId ?? "", residentId: "", date: today, start: "18:00", end: "19:00", guests: "0", notes: "", officeNotes: "", override: false, overrideReason: "" },
    });
    const [chosenId, override] = useWatch({ control, name: ["facilityId", "override"] });
    const facility = options.facilities.find((f) => f.id === chosenId);

    // Residents who live in the facility's building now
    const residents = useMemo(() => (facility ? options.residents.filter((r) => r.buildingId === facility.buildingId) : []), [options.residents, facility]);

    const onSubmit = async (values: OfficeBookingFormValues) => {
        const result = await createBookingForResident(toOfficeBookingPayload(values));
        if (!result.ok) return setError("root", { message: result.error });
        onSaved(`${result.data.code} booked`);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex max-h-[calc(90vh-80px)] flex-col">
            <div className="flex-1 space-y-4 overflow-y-auto p-6">
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Facility" htmlFor="facilityId" required error={errors.facilityId?.message}>
                        <select
                            id="facilityId"
                            {...register("facilityId", { onChange: () => setValue("residentId", "") })}
                            disabled={!!facilityId}
                            aria-invalid={!!errors.facilityId}
                            className={cn(inputClass, "h-10")}
                        >
                            <option value="">Select a facility</option>
                            {options.facilities.map((f) => (
                                <option key={f.id} value={f.id}>
                                    {f.name} ({f.code})
                                </option>
                            ))}
                        </select>
                    </Field>
                    <Field label="Resident" htmlFor="residentId" required error={errors.residentId?.message} hint={facility && residents.length === 0 ? "Nobody lives in this building now" : "Current residents of the building"}>
                        <select id="residentId" {...register("residentId")} disabled={!facility} aria-invalid={!!errors.residentId} className={cn(inputClass, "h-10")}>
                            <option value="">Select the resident</option>
                            {residents.map((r) => (
                                <option key={r.residentId} value={r.residentId}>
                                    {r.unitNumber} — {r.name}
                                </option>
                            ))}
                        </select>
                    </Field>
                </div>

                {/* The facility's main rules, so the office books something the API accepts */}
                {facility && (
                    <p className="rounded-control bg-bg px-3 py-2 text-caption text-ink-2">
                        {capacityText(facility.capacity)} · {facility.mode === "SLOTS" && facility.slotMinutes ? `${durationText(facility.slotMinutes)} slots` : `free times, ${durationText(facility.minMinutes)} min`} · up to{" "}
                        {durationText(facility.maxMinutes)} · {hoursText(facility.openingHours)}
                    </p>
                )}

                <div className="grid gap-4 sm:grid-cols-4">
                    <Field label="Date" htmlFor="date" required error={errors.date?.message} className="sm:col-span-2">
                        <input id="date" type="date" {...register("date")} className={cn(inputClass, "h-10")} />
                    </Field>
                    <Field label="From" htmlFor="start" required error={errors.start?.message}>
                        <select id="start" {...register("start")} className={cn(inputClass, "h-10")}>
                            {STARTS.map((t) => (
                                <option key={t} value={t}>
                                    {t}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <Field label="Until" htmlFor="end" required error={errors.end?.message}>
                        <select id="end" {...register("end")} className={cn(inputClass, "h-10")}>
                            {ENDS.map((t) => (
                                <option key={t} value={t}>
                                    {t}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <Field label="Guests" htmlFor="guests" error={errors.guests?.message} hint={facility ? `At most ${facility.maxGuests}` : undefined}>
                        <input id="guests" inputMode="numeric" {...register("guests")} className={cn(inputClass, "h-10")} />
                    </Field>
                </div>

                <Field label="Note for the resident" htmlFor="notes" error={errors.notes?.message}>
                    <input id="notes" {...register("notes")} className={cn(inputClass, "h-10")} />
                </Field>
                <Field label="Office notes" htmlFor="officeNotes" error={errors.officeNotes?.message} hint="Never shown to residents">
                    <input id="officeNotes" {...register("officeNotes")} className={cn(inputClass, "h-10")} />
                </Field>

                {/* Override (facilities.approve only) */}
                {options.canOverride && (
                    <div className="rounded-control border border-warning-line bg-warning-soft/50 p-3">
                        <label className="flex items-center gap-2 text-small font-medium text-warning-ink">
                            <input type="checkbox" {...register("override")} className="size-4 accent-warning" />
                            <ShieldAlert className="size-4" /> Override the booking rules (notice, days ahead, limits per unit)
                        </label>
                        {override && (
                            <Field label="Reason" htmlFor="overrideReason" required error={errors.overrideReason?.message} hint="Written in the audit log. Capacity, closures and blocked units still apply." className="mt-3">
                                <input id="overrideReason" {...register("overrideReason")} className={cn(inputClass, "h-10")} />
                            </Field>
                        )}
                    </div>
                )}
            </div>

            {/* ---------- Footer ---------- */}
            <div className="flex items-center justify-end gap-2 border-t border-border bg-bg/60 px-6 py-4">
                {errors.root && <p role="alert" className="me-auto text-small font-medium text-danger">{errors.root.message}</p>}
                <button type="button" onClick={onCancel} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                    Cancel
                </button>
                <button type="submit" disabled={isSubmitting} className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60">
                    {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                    Book
                </button>
            </div>
        </form>
    );
}
