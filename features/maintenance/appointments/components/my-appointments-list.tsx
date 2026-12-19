"use client";
/**
 * File: features/maintenance/appointments/components/my-appointments-list.tsx
 * Purpose: The resident's "My appointments" (Step 35): visits for their current unit — what (title, preventive or
 *          repair), when (company time zone), who (technician names or the vendor company), the status; "Confirm" on a
 *          proposed visit and "Ask for another time" (with a note) on an upcoming one. No costs, notes, phones or
 *          work-order numbers (the API never sends them).
 */
import { useState, useTransition } from "react";
import { CalendarCheck, CalendarClock, CalendarX2, Loader2, Wrench } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Badge from "@/components/ui/badge";
import EmptyState from "@/components/ui/empty-state";
import Field, { inputClass } from "@/components/ui/form/field";
import Modal from "@/components/ui/modal";
import { useTimeZone } from "@/lib/time-zone";
import { cn } from "@/lib/utils";
import { confirmMyAppointment, requestAnotherTime } from "../actions";
import { requestChangeFormSchema, type RequestChangeFormValues } from "../schema";
import { APPOINTMENT_STATUS_LABEL, APPOINTMENT_STATUS_TONE } from "../tones";
import type { ResidentAppointment } from "../types";
import { windowText } from "../window";
import { Tx, useTr } from "@/i18n/tx";

export default function MyAppointmentsList({ appointments }: { appointments: ResidentAppointment[] }) {
    const tz = useTimeZone();
    const [changing, setChanging] = useState<ResidentAppointment | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    if (appointments.length === 0) {
        return <EmptyState icon={CalendarCheck} title="No visits planned" description="When maintenance needs to enter your unit, the visit appears here for you to confirm." />;
    }

    const confirm = (id: string) =>
        startTransition(async () => {
            setError(null);
            const result = await confirmMyAppointment(id);
            if (!result.ok) setError(result.error);
        });

    return (
        <>
            {error && (
                <p role="alert" className="mb-4 rounded-control border border-danger-line bg-danger-soft px-4 py-3 text-small font-medium text-danger-ink">
                    <Tx>{error}</Tx>
                </p>
            )}
            <ul className="grid gap-4 md:grid-cols-2">
                {appointments.map((a) => (
                    <li key={a.id} className="rounded-card border border-border bg-surface p-5 shadow-card">
                        <div className="mb-3 flex items-start justify-between gap-3">
                            <div>
                                <p className="font-semibold text-ink">{a.title}</p>
                                <p className="text-caption text-ink-3">
                                    <Tx>{a.kind === "preventive" ? "Preventive maintenance" : "Repair / maintenance"} · {a.unitNumber}, {a.buildingName}</Tx>
                                </p>
                            </div>
                            <Badge tone={a.changeRequested ? "warning" : APPOINTMENT_STATUS_TONE[a.status]} dot>
                                {a.changeRequested && a.status === "TO_BOOK" ? "Waiting for a new time" : APPOINTMENT_STATUS_LABEL[a.status]}
                            </Badge>
                        </div>

                        <p className="flex items-center gap-2 text-body font-medium text-ink">
                            <CalendarClock className="size-4 text-primary-600" />
                            <Tx>{windowText(a.startsAt, a.endsAt, tz, "The office will propose a new time")}</Tx>
                        </p>
                        {a.who && (
                            <p className="mt-1 flex items-center gap-2 text-small text-ink-2">
                                <Wrench className="size-4 text-ink-3" />
                                {a.who}
                            </p>
                        )}
                        {a.residentNote && a.changeRequested && <p className="mt-2 text-caption text-ink-3"><Tx>Your note: {a.residentNote}</Tx></p>}

                        {/* ---------- Actions ---------- */}
                        {(a.canConfirm || a.canRequestChange) && (
                            <div className="mt-4 flex flex-wrap gap-2">
                                {a.canConfirm && (
                                    <button type="button" disabled={pending} onClick={() => confirm(a.id)} className="inline-flex h-9 items-center gap-2 rounded-control bg-primary-600 px-4 text-small font-medium text-white hover:bg-primary-700 disabled:opacity-60">
                                        {pending ? <Loader2 className="size-4 animate-spin" /> : <CalendarCheck className="size-4" />}
                                        <Tx>Confirm this time</Tx>
                                    </button>
                                )}
                                {a.canRequestChange && (
                                    <button type="button" onClick={() => setChanging(a)} className="inline-flex h-9 items-center gap-2 rounded-control border border-border bg-surface px-4 text-small font-medium text-ink-2 hover:bg-bg">
                                        <CalendarX2 className="size-4" />
                                        <Tx>Ask for another time</Tx>
                                    </button>
                                )}
                            </div>
                        )}
                    </li>
                ))}
            </ul>

            <Modal open={!!changing} onClose={() => setChanging(null)} className="max-w-lg" icon={CalendarX2} title="Ask for another time" description={changing ? windowText(changing.startsAt, changing.endsAt, tz) : ""}>
                {changing && <RequestChangeForm id={changing.id} onClose={() => setChanging(null)} />}
            </Modal>
        </>
    );
}

// "Which days or times suit you?" → the office books again
function RequestChangeForm({ id, onClose }: { id: string; onClose: () => void }) {
    const tr = useTr();
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<RequestChangeFormValues>({ resolver: zodResolver(requestChangeFormSchema), defaultValues: { note: "" } });

    const onSubmit = async (v: RequestChangeFormValues) => {
        const result = await requestAnotherTime(id, v.note);
        if (!result.ok) return setError("root", { message: result.error });
        onClose();
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col">
            <div className="p-6">
                <Field label="Which days or times suit you?" htmlFor="note" required error={errors.note?.message} hint="The office will propose a new time">
                    <textarea id="note" rows={3} {...register("note")} aria-invalid={!!errors.note} placeholder={tr("e.g. any morning next week")} className={cn(inputClass, "py-2")} />
                </Field>
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-border bg-bg/60 px-6 py-4">
                {errors.root && <p role="alert" className="me-auto text-small font-medium text-danger">{errors.root.message}</p>}
                <button type="button" onClick={onClose} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                    <Tx>Back</Tx>
                </button>
                <button type="submit" disabled={isSubmitting} className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60">
                    {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                    <Tx>Send</Tx>
                </button>
            </div>
        </form>
    );
}
