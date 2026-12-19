"use client";
/**
 * File: features/facilities/components/resident-booking-panel.tsx
 * Purpose: The resident's "Book a facility" page body (Step 37): the availability grid of the facility (free / full /
 *          closed only) — a free cell opens the booking dialog: until when (the following free cells, up to the longest
 *          booking), guests (shared facilities count 1 + guests places), a note. A facility that needs approval says so;
 *          a fee / deposit is shown (paid at the office — online payment comes later). The API checks every rule again
 *          (409 when someone booked the same time a moment earlier — the grid reloads).
 */
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarCheck2, CheckCircle2, Clock, Loader2 } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import Modal from "@/components/ui/modal";
import { formatDate, formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { bookFacility } from "../actions";
import { myBookingFormSchema, type MyBookingFormValues } from "../schema";
import { endOptions } from "../slots";
import type { Availability, AvailabilityDay, MyFacility } from "../types";
import AvailabilityGrid from "./availability-grid";
import { Tx, useTr } from "@/i18n/tx";

type ResidentBookingPanelProps = { facility: MyFacility; availability: Availability; from: string; days: 1 | 7; blockedReason?: string };

export default function ResidentBookingPanel({ facility, availability, from, days, blockedReason }: ResidentBookingPanelProps) {
    const [pick, setPick] = useState<{ day: AvailabilityDay; index: number } | null>(null);
    const [done, setDone] = useState<string | null>(null);
    const canPick = facility.canBook && !blockedReason;

    return (
        <div className="space-y-4">
            {done && (
                <p role="status" className="flex items-center gap-2 rounded-control border border-success-line bg-success-soft px-4 py-3 text-small font-medium text-success-ink">
                    <CheckCircle2 className="size-4" /> {done}
                </p>
            )}
            {!facility.canBook && <p className="rounded-control border border-warning-line bg-warning-soft px-4 py-3 text-small text-warning-ink"><Tx>Your resident type can&apos;t book this facility.</Tx></p>}
            {blockedReason && <p className="rounded-control border border-danger-line bg-danger-soft px-4 py-3 text-small text-danger-ink"><Tx>Bookings are blocked for your unit: {blockedReason}</Tx></p>}

            <AvailabilityGrid
                availability={availability}
                from={from}
                days={days}
                baseHref={`/book/${facility.id}`}
                capacity={facility.capacity}
                onPick={canPick ? (day, index) => (setDone(null), setPick({ day, index })) : undefined}
            />

            <Modal open={!!pick} onClose={() => setPick(null)} className="max-w-lg" icon={CalendarCheck2} title={`Book ${facility.name}`} description={pick ? `${formatDate(pick.day.date)} · from ${pick.day.cells[pick.index].start}` : ""}>
                {pick && (
                    <BookDialog
                        facility={facility}
                        day={pick.day}
                        index={pick.index}
                        onClose={() => setPick(null)}
                        onBooked={(text) => {
                            setPick(null);
                            setDone(text);
                        }}
                    />
                )}
            </Modal>
        </div>
    );
}

function BookDialog({ facility, day, index, onClose, onBooked }: { facility: MyFacility; day: AvailabilityDay; index: number; onClose: () => void; onBooked: (text: string) => void }) {
    const tr = useTr();
    const router = useRouter();
    const start = day.cells[index].start;
    const {
        register,
        control,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<MyBookingFormValues>({
        resolver: zodResolver(myBookingFormSchema),
        defaultValues: { end: endOptions(day.cells, index, facility)[0] ?? "", guests: "0", notes: "" },
    });
    const guests = Number(useWatch({ control, name: "guests" })) || 0;

    // Ends that still fit the chosen number of people
    const ends = useMemo(() => endOptions(day.cells, index, facility, 1 + guests), [day.cells, index, facility, guests]);

    const onSubmit = async (v: MyBookingFormValues) => {
        const result = await bookFacility({ facilityId: facility.id, date: day.date, start, end: v.end, guests: Number(v.guests), notes: v.notes || null });
        if (!result.ok) {
            router.refresh(); // someone may have taken the time: show the new grid behind the message
            return setError("root", { message: result.error });
        }
        onBooked(result.data.status === "REQUESTED" ? `${result.data.code} sent — the office will confirm it` : `${result.data.code} confirmed`);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col">
            <div className="space-y-4 p-6">
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="From" htmlFor="start">
                        <p id="start" className="flex h-10 items-center gap-2 font-semibold text-ink">
                            <Clock className="size-4 text-ink-3" /> {start}
                        </p>
                    </Field>
                    <Field label="Until" htmlFor="end" required error={errors.end?.message}>
                        <select id="end" {...register("end")} className={cn(inputClass, "h-10")}>
                            {ends.length === 0 && <option value=""><Tx>No time left for this many people</Tx></option>}
                            {ends.map((t) => (
                                <option key={t} value={t}>
                                    {t}
                                </option>
                            ))}
                        </select>
                    </Field>
                </div>
                {facility.maxGuests > 0 && (
                    <Field label="Guests" htmlFor="guests" error={errors.guests?.message} hint={`At most ${facility.maxGuests}${facility.capacity > 1 ? " — each guest uses a place" : ""}`}>
                        <input id="guests" inputMode="numeric" {...register("guests")} className={cn(inputClass, "h-10")} />
                    </Field>
                )}
                <Field label="Note for the office" htmlFor="notes" error={errors.notes?.message}>
                    <input id="notes" {...register("notes")} placeholder={tr("Optional")} className={cn(inputClass, "h-10")} />
                </Field>

                {/* What happens next */}
                <ul className="space-y-1 rounded-control bg-bg px-4 py-3 text-caption text-ink-2">
                    {facility.requiresApproval && <li><Tx>• The office confirms this booking — you&apos;ll see it in My Bookings.</Tx></li>}
                    {(facility.fee !== undefined || facility.deposit !== undefined) && (
                        <li>
                            <Tx>
                                {facility.fee === undefined
                                    ? `• Deposit ${formatMoney(facility.deposit!)} — paid at the management office.`
                                    : facility.deposit === undefined
                                      ? `• Fee ${formatMoney(facility.fee)} — paid at the management office.`
                                      : `• Fee ${formatMoney(facility.fee)} · Deposit ${formatMoney(facility.deposit)} — paid at the management office.`}
                            </Tx>
                        </li>
                    )}
                    <li><Tx>• You can cancel up to {facility.cancelCutoffHours} hour(s) before the start.</Tx></li>
                </ul>
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-border bg-bg/60 px-6 py-4">
                {errors.root && <p role="alert" className="me-auto text-small font-medium text-danger">{errors.root.message}</p>}
                <button type="button" onClick={onClose} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                    <Tx>Back</Tx>
                </button>
                <button type="submit" disabled={isSubmitting || ends.length === 0} className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60">
                    {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                    <Tx>{facility.requiresApproval ? "Send request" : "Book"}</Tx>
                </button>
            </div>
        </form>
    );
}
