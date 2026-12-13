"use client";
/**
 * File: features/facilities/components/closures-panel.tsx
 * Purpose: Closures / blackout periods (Step 37): the list (when, which facility or the whole building, reason, how many
 *          open bookings are still waiting for a decision) with:
 *          - "Add closure" (facilities.create, on a facility page): this facility or every facility of its building,
 *            start / end date + time (company time zone; "24:00" = end of the day), reason. New bookings in the window are
 *            refused; open bookings already there are flagged — the answer says how many
 *          - "Cancel N bookings" / "Keep them" (facilities.approve): one decision for the flagged bookings, with a reason /
 *            note (each booking gets its own audit row and timeline line)
 *          - Remove (facilities.delete): bookings no other closure covers lose their flag
 */
import { useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Ban, CalendarOff, Check, Loader2, Plus, Trash2 } from "lucide-react";
import Badge from "@/components/ui/badge";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Field, { inputClass } from "@/components/ui/form/field";
import Modal from "@/components/ui/modal";
import { useTimeZone } from "@/lib/time-zone";
import { cn } from "@/lib/utils";
import { createClosure, deleteClosure, resolveClosure } from "../actions";
import { toClosurePayload } from "../payload";
import { closureFormSchema, textFormSchema, type ClosureFormValues, type TextFormValues } from "../schema";
import { timeSteps, windowText } from "../slots";
import type { Closure } from "../types";

type ClosuresPanelProps = {
    closures: Closure[];
    facility?: { id: string; name: string; buildingId: string; buildingName: string }; // given → "Add closure" for it
    can: { create: boolean; delete: boolean; approve: boolean };
    today: string;
    showFacility?: boolean; // the list page shows which facility each closure is for
};

export default function ClosuresPanel({ closures, facility, can, today, showFacility }: ClosuresPanelProps) {
    const tz = useTimeZone();
    const [adding, setAdding] = useState(false);
    const [resolving, setResolving] = useState<{ closure: Closure; action: "cancel" | "keep" } | null>(null);
    const [removing, setRemoving] = useState<Closure | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    const remove = (c: Closure) =>
        startTransition(async () => {
            const result = await deleteClosure(c.id);
            if (!result.ok) return setError(result.error);
            setRemoving(null);
        });

    return (
        <div className="space-y-4">
            {/* ---------- Header ---------- */}
            <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-small text-ink-3">Closures block new bookings. Bookings already in a closure wait for your decision.</p>
                {facility && can.create && (
                    <button type="button" onClick={() => setAdding(true)} className="inline-flex h-9 items-center gap-2 rounded-control bg-primary-600 px-4 text-small font-medium text-white hover:bg-primary-700">
                        <Plus className="size-4" /> Add closure
                    </button>
                )}
            </div>
            {notice && (
                <p role="status" className="rounded-control border border-warning-line bg-warning-soft px-3 py-2 text-small text-warning-ink">
                    {notice}
                </p>
            )}

            {/* ---------- List ---------- */}
            {closures.length === 0 ? (
                <p className="flex items-center gap-2 text-small text-ink-3">
                    <CalendarOff className="size-4" /> No closures planned.
                </p>
            ) : (
                <ul className="divide-y divide-border rounded-control border border-border">
                    {closures.map((c) => (
                        <li key={c.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                            <div className="min-w-60 flex-1">
                                <p className="font-semibold text-ink">{windowText(c.startsAt, c.endsAt, tz)}</p>
                                <p className="text-small text-ink-2">
                                    {c.reason}
                                    <span className="text-caption text-ink-3">
                                        {" "}
                                        · {c.wholeBuilding ? `every facility of ${c.buildingName}` : showFacility ? c.facilityName : "this facility"} · by {c.createdByName}
                                    </span>
                                </p>
                            </div>
                            {c.flagged > 0 && (
                                <Badge tone="danger" dot>
                                    {c.flagged} booking(s) to decide
                                </Badge>
                            )}
                            {c.flagged > 0 && can.approve && (
                                <>
                                    <button type="button" onClick={() => setResolving({ closure: c, action: "cancel" })} className="inline-flex h-8 items-center gap-1.5 rounded-control border border-danger-line px-3 text-small font-medium text-danger-ink hover:bg-danger-soft">
                                        <Ban className="size-3.5" /> Cancel them
                                    </button>
                                    <button type="button" onClick={() => setResolving({ closure: c, action: "keep" })} className="inline-flex h-8 items-center gap-1.5 rounded-control border border-border px-3 text-small font-medium text-ink-2 hover:bg-bg">
                                        <Check className="size-3.5" /> Keep them
                                    </button>
                                </>
                            )}
                            {can.delete && (
                                <button type="button" onClick={() => (setError(null), setRemoving(c))} aria-label="Remove closure" className="grid size-8 place-items-center rounded-control text-ink-3 hover:bg-danger-soft hover:text-danger-ink">
                                    <Trash2 className="size-4" />
                                </button>
                            )}
                        </li>
                    ))}
                </ul>
            )}

            {/* ---------- Dialogs ---------- */}
            {facility && (
                <Modal open={adding} onClose={() => setAdding(false)} className="max-w-lg" icon={CalendarOff} title="Add closure" description={facility.name}>
                    {adding && (
                        <ClosureForm
                            facility={facility}
                            today={today}
                            onClose={() => setAdding(false)}
                            onSaved={(flagged) => {
                                setAdding(false);
                                setNotice(flagged ? `${flagged} booking(s) fall in this closure — cancel or keep them below.` : null);
                            }}
                        />
                    )}
                </Modal>
            )}

            <Modal
                open={!!resolving}
                onClose={() => setResolving(null)}
                className="max-w-lg"
                title={resolving?.action === "cancel" ? "Cancel the bookings in this closure" : "Keep the bookings despite the closure"}
                description={resolving ? `${resolving.closure.flagged} booking(s) · ${resolving.closure.reason}` : ""}
            >
                {resolving && <ResolveForm closure={resolving.closure} action={resolving.action} onClose={() => setResolving(null)} />}
            </Modal>

            <ConfirmDialog
                open={!!removing}
                title="Remove closure"
                message={<>Remove the closure &quot;{removing?.reason}&quot;? New bookings in that time become possible again.</>}
                confirmLabel="Remove"
                pending={pending}
                error={error}
                onConfirm={() => removing && remove(removing)}
                onClose={() => setRemoving(null)}
            />
        </div>
    );
}

const STARTS = timeSteps();
const ENDS = timeSteps(true);

// Add closure: this facility or the whole building, from → until, reason
function ClosureForm({ facility, today, onClose, onSaved }: { facility: NonNullable<ClosuresPanelProps["facility"]>; today: string; onClose: () => void; onSaved: (flagged: number) => void }) {
    const {
        register,
        control,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<ClosureFormValues>({
        resolver: zodResolver(closureFormSchema),
        defaultValues: { wholeBuilding: false, startDate: today, startTime: "00:00", endDate: today, endTime: "24:00", reason: "" },
    });
    const whole = useWatch({ control, name: "wholeBuilding" });

    const onSubmit = async (v: ClosureFormValues) => {
        const result = await createClosure(toClosurePayload(v, facility));
        if (!result.ok) return setError("root", { message: result.error });
        onSaved(result.data.flagged);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col">
            <div className="space-y-4 p-6">
                <label className="flex items-center gap-2 text-small text-ink-2">
                    <input type="checkbox" {...register("wholeBuilding")} className="size-4 accent-primary-600" />
                    Close every facility of {facility.buildingName} (e.g. a water shutdown)
                </label>
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="From" htmlFor="startDate" required error={errors.startDate?.message}>
                        <div className="flex gap-2">
                            <input id="startDate" type="date" {...register("startDate")} className={cn(inputClass, "h-10")} />
                            <select aria-label="Start time" {...register("startTime")} className={cn(inputClass, "h-10 w-28")}>
                                {STARTS.map((t) => (
                                    <option key={t} value={t}>
                                        {t}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </Field>
                    <Field label="Until" htmlFor="endDate" required error={errors.endDate?.message}>
                        <div className="flex gap-2">
                            <input id="endDate" type="date" {...register("endDate")} className={cn(inputClass, "h-10")} />
                            <select aria-label="End time" {...register("endTime")} className={cn(inputClass, "h-10 w-28")}>
                                {ENDS.map((t) => (
                                    <option key={t} value={t}>
                                        {t}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </Field>
                </div>
                <Field label="Reason" htmlFor="reason" required error={errors.reason?.message} hint="Shown to residents when they try to book">
                    <input id="reason" {...register("reason")} placeholder="e.g. Pool maintenance, Ramadan hours, private event" className={cn(inputClass, "h-10")} />
                </Field>
                {whole && <p className="text-caption text-warning-ink">Every facility of the building is closed in this time.</p>}
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-border bg-bg/60 px-6 py-4">
                {errors.root && <p role="alert" className="me-auto text-small font-medium text-danger">{errors.root.message}</p>}
                <button type="button" onClick={onClose} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                    Cancel
                </button>
                <button type="submit" disabled={isSubmitting} className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60">
                    {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                    Add closure
                </button>
            </div>
        </form>
    );
}

// Cancel / keep every flagged booking of the closure (reason / note required, written per booking)
function ResolveForm({ closure, action, onClose }: { closure: Closure; action: "cancel" | "keep"; onClose: () => void }) {
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<TextFormValues>({ resolver: zodResolver(textFormSchema(true)), defaultValues: { text: action === "cancel" ? closure.reason : "" } });

    const onSubmit = async (v: TextFormValues) => {
        const result = await resolveClosure(closure.id, action, v.text);
        if (!result.ok) return setError("root", { message: result.error });
        onClose();
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col">
            <div className="p-6">
                <Field label={action === "cancel" ? "Reason (shown to the residents)" : "Why they are kept"} htmlFor="text" required error={errors.text?.message}>
                    <textarea id="text" rows={3} {...register("text")} aria-invalid={!!errors.text} className={cn(inputClass, "py-2")} />
                </Field>
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-border bg-bg/60 px-6 py-4">
                {errors.root && <p role="alert" className="me-auto text-small font-medium text-danger">{errors.root.message}</p>}
                <button type="button" onClick={onClose} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                    Back
                </button>
                <button
                    type="submit"
                    disabled={isSubmitting}
                    className={cn("inline-flex h-10 items-center gap-2 rounded-control px-5 font-medium text-white disabled:opacity-60", action === "cancel" ? "bg-danger hover:opacity-90" : "bg-primary-600 hover:bg-primary-700")}
                >
                    {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                    {action === "cancel" ? `Cancel ${closure.flagged} booking(s)` : `Keep ${closure.flagged} booking(s)`}
                </button>
            </div>
        </form>
    );
}
