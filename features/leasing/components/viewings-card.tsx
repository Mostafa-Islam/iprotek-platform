"use client";
/**
 * File: features/leasing/components/viewings-card.tsx
 * Purpose: Viewings of an enquiry (newest first): unit, date / time (company time zone), outcome, notes — plus "Add
 *          viewing" and "Edit" (outcome / notes / time) while the enquiry is open (leasing.edit). The first viewing moves a
 *          new enquiry to "Viewing" (the API does it).
 */
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarCheck, Loader2, Pencil, Plus } from "lucide-react";
import Badge from "@/components/ui/badge";
import FormattedDate from "@/components/ui/formatted-date";
import Field, { inputClass } from "@/components/ui/form/field";
import Modal from "@/components/ui/modal";
import { cn } from "@/lib/utils";
import { addViewing, updateViewing } from "../actions";
import { toViewingPayload, toViewingValues } from "../payload";
import { viewingFormSchema, type ViewingFormValues } from "../schema";
import { OUTCOME_LABEL, OUTCOME_OPTIONS, OUTCOME_TONE } from "../tones";
import type { Viewing } from "../types";

type ViewingsCardProps = {
    enquiryId: string;
    viewings: Viewing[];
    units: { id: string; number: string }[]; // units of the enquiry's building
    today: string; // company today (default date of a new viewing)
    canEdit: boolean;
};

export default function ViewingsCard({ enquiryId, viewings, units, today, canEdit }: ViewingsCardProps) {
    // null = closed · "new" = add · a viewing = edit it
    const [editing, setEditing] = useState<Viewing | "new" | null>(null);

    return (
        <div className="space-y-3">
            {canEdit && (
                <button type="button" onClick={() => setEditing("new")} className="inline-flex h-9 items-center gap-2 rounded-control border border-border bg-surface px-4 text-small font-medium text-ink-2 hover:bg-bg">
                    <Plus className="size-4" />
                    Add viewing
                </button>
            )}

            {viewings.length === 0 ? (
                <p className="text-small text-ink-3">No viewings yet.</p>
            ) : (
                <ul className="divide-y divide-border">
                    {viewings.map((v) => (
                        <li key={v.id} className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                            <div className="min-w-0">
                                <p className="font-medium text-ink">
                                    {v.unitNumber} · <FormattedDate value={v.at} time />
                                </p>
                                {v.notes && <p className="text-small text-ink-2">{v.notes}</p>}
                                <p className="text-caption text-ink-3">by {v.createdByName}</p>
                            </div>
                            <div className="flex items-center gap-2">
                                {v.outcome ? <Badge tone={OUTCOME_TONE[v.outcome]}>{OUTCOME_LABEL[v.outcome]}</Badge> : <Badge tone="primary">Planned</Badge>}
                                {canEdit && (
                                    <button type="button" aria-label={`Edit viewing of ${v.unitNumber}`} onClick={() => setEditing(v)} className="grid size-8 place-items-center rounded-control text-ink-3 hover:bg-bg hover:text-ink">
                                        <Pencil className="size-4" />
                                    </button>
                                )}
                            </div>
                        </li>
                    ))}
                </ul>
            )}

            {editing && (
                <Modal open onClose={() => setEditing(null)} className="max-w-lg" icon={CalendarCheck} title={editing === "new" ? "Add viewing" : `Viewing of ${editing.unitNumber}`}>
                    <ViewingForm enquiryId={enquiryId} viewing={editing === "new" ? undefined : editing} units={units} today={today} onClose={() => setEditing(null)} />
                </Modal>
            )}
        </div>
    );
}

// Add / edit one viewing (date + time in the company time zone — the API turns them into the instant)
function ViewingForm({ enquiryId, viewing, units, today, onClose }: { enquiryId: string; viewing?: Viewing; units: { id: string; number: string }[]; today: string; onClose: () => void }) {
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<ViewingFormValues>({
        resolver: zodResolver(viewingFormSchema),
        defaultValues: viewing ? toViewingValues(viewing) : { unitId: units.length === 1 ? units[0].id : "", date: today, time: "10:00", outcome: "", notes: "" },
    });

    const onSubmit = async (values: ViewingFormValues) => {
        const payload = toViewingPayload(values);
        const result = viewing ? await updateViewing(enquiryId, viewing.id, payload) : await addViewing(enquiryId, payload);
        if (!result.ok) return setError("root", { message: result.error });
        onClose();
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col">
            <div className="space-y-4 p-6">
                <Field label="Unit" htmlFor="unitId" required error={errors.unitId?.message}>
                    <select id="unitId" {...register("unitId")} aria-invalid={!!errors.unitId} className={cn(inputClass, "h-10")}>
                        <option value="">Select a unit</option>
                        {units.map((u) => (
                            <option key={u.id} value={u.id}>
                                {u.number}
                            </option>
                        ))}
                    </select>
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Date" htmlFor="date" required error={errors.date?.message}>
                        <input id="date" type="date" {...register("date")} className={cn(inputClass, "h-10")} />
                    </Field>
                    <Field label="Time" htmlFor="time" required error={errors.time?.message} hint="Company time zone">
                        <input id="time" type="time" step={900} {...register("time")} className={cn(inputClass, "h-10")} />
                    </Field>
                </div>
                <Field label="Outcome" htmlFor="outcome" hint="Leave empty while it is planned">
                    <select id="outcome" {...register("outcome")} className={cn(inputClass, "h-10")}>
                        <option value="">Planned</option>
                        {OUTCOME_OPTIONS.map((o) => (
                            <option key={o.value} value={o.value}>
                                {o.label}
                            </option>
                        ))}
                    </select>
                </Field>
                <Field label="Notes" htmlFor="notes" error={errors.notes?.message}>
                    <textarea id="notes" rows={3} {...register("notes")} className={cn(inputClass, "py-2")} />
                </Field>
            </div>

            {/* ---------- Footer ---------- */}
            <div className="flex items-center justify-end gap-2 border-t border-border bg-bg/60 px-6 py-4">
                {errors.root && <p role="alert" className="me-auto text-small font-medium text-danger">{errors.root.message}</p>}
                <button type="button" onClick={onClose} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                    Cancel
                </button>
                <button type="submit" disabled={isSubmitting} className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60">
                    {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                    {viewing ? "Save" : "Add viewing"}
                </button>
            </div>
        </form>
    );
}
