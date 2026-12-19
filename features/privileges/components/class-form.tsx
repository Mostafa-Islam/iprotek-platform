"use client";
/**
 * File: features/privileges/components/class-form.tsx
 * Purpose: Add / Edit class (Step 44; pass "item" to edit): what, where, once or weekly, seats, price, cut-off, tiers. Before saving, a
 *          clash with facility bookings in the same common area is shown once — "Save anyway" keeps both (nothing is closed by itself).
 */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarDays, ScrollText, TriangleAlert, Users } from "lucide-react";
import DialogFooter from "@/components/ui/dialog-footer";
import Field, { inputClass } from "@/components/ui/form/field";
import FormSection from "@/components/ui/form/form-section";
import { cn } from "@/lib/utils";
import { checkClashes, saveClass } from "../actions";
import { classFormSchema, toClassPayload, toClassValues, type ClassFormValues } from "../schema";
import { DAY_SHORT, KIND_OPTIONS } from "../tones";
import type { Clash, ClassBase, PrivilegeOptions } from "../types";
import ClashList from "./clash-list";
import { Chips } from "./parts";

const areaName = (type: string) => type.charAt(0).toUpperCase() + type.slice(1).replace(/[-_]/g, " ");

export default function ClassForm({ item, options, today, onClose }: { item?: ClassBase; options: PrivilegeOptions; today: string; onClose: () => void }) {
    const router = useRouter();
    const { register, control, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<ClassFormValues>({ resolver: zodResolver(classFormSchema), mode: "onTouched", defaultValues: toClassValues(item, today) });
    const [buildingId, placeUnitId, repeat] = useWatch({ control, name: ["buildingId", "placeUnitId", "repeat"] });
    const [seen, setSeen] = useState<{ key: string; clashes: Clash[] } | null>(null); // clashes the user has already read

    const onSubmit = async (v: ClassFormValues) => {
        const payload = toClassPayload(v);
        // Same place and times as the warning that is on the screen → save; otherwise look first
        const key = JSON.stringify([payload.placeUnitId, payload.repeat, payload.weekdays, payload.startsOn, payload.endsOn, payload.startTime, payload.durationMinutes]);
        if (payload.placeUnitId && seen?.key !== key) {
            const found = await checkClashes(payload);
            if (!found.ok) return setError("root", { message: found.error });
            if (found.data.length) return setSeen({ key, clashes: found.data });
        }
        const result = await saveClass(item?.id, payload);
        if (!result.ok) return setError("root", { message: result.error });
        onClose();
        if (!item && result.data.id) router.push(`/classes/${result.data.id}`);
    };

    const areas = options.areas.filter((a) => !buildingId || a.buildingId === buildingId);

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex max-h-[calc(90vh-80px)] flex-col">
            <div className="flex-1 space-y-8 overflow-y-auto p-6">
                {/* ---------- Class ---------- */}
                <FormSection icon={ScrollText} title="Class">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Title" htmlFor="title" required error={errors.title?.message}>
                            <input id="title" {...register("title")} placeholder="e.g. Morning yoga" aria-invalid={!!errors.title} className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="Arabic title" htmlFor="titleAr" error={errors.titleAr?.message}>
                            <input id="titleAr" dir="rtl" {...register("titleAr")} className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="Kind" htmlFor="kind">
                            <select id="kind" {...register("kind")} className={cn(inputClass, "h-10")}>
                                {KIND_OPTIONS.map((k) => (
                                    <option key={k.value} value={k.value}>
                                        {k.label}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field label="Instructor" htmlFor="instructor" error={errors.instructor?.message}>
                            <input id="instructor" {...register("instructor")} className={cn(inputClass, "h-10")} />
                        </Field>
                    </div>
                    <Field label="Description" htmlFor="description" error={errors.description?.message} hint="Shown to residents">
                        <textarea id="description" rows={2} {...register("description")} className={cn(inputClass, "py-2")} />
                    </Field>
                </FormSection>

                {/* ---------- Where and when ---------- */}
                <FormSection icon={CalendarDays} title="Where and when (company time zone)">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="For the residents of" htmlFor="buildingId">
                            <select id="buildingId" {...register("buildingId")} className={cn(inputClass, "h-10")}>
                                {options.scopeAll ? <option value="">Every building</option> : <option value="">Choose your building…</option>}
                                {options.buildings.map((b) => (
                                    <option key={b.id} value={b.id}>
                                        {b.name}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field label="Common area" htmlFor="placeUnitId" hint="We check it for facility bookings">
                            <select id="placeUnitId" {...register("placeUnitId")} className={cn(inputClass, "h-10")}>
                                <option value="">Somewhere else (type it)</option>
                                {areas.map((a) => (
                                    <option key={a.id} value={a.id}>
                                        {areaName(a.type)} ({a.number}) — {options.buildings.find((b) => b.id === a.buildingId)?.name}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        {!placeUnitId && (
                            <Field label="Place" htmlFor="placeText" required error={errors.placeText?.message} className="sm:col-span-2">
                                <input id="placeText" {...register("placeText")} aria-invalid={!!errors.placeText} className={cn(inputClass, "h-10")} />
                            </Field>
                        )}
                        <Field label="Repeat" htmlFor="repeat">
                            <select id="repeat" {...register("repeat")} className={cn(inputClass, "h-10")}>
                                <option value="WEEKLY">Every week</option>
                                <option value="ONCE">Once</option>
                            </select>
                        </Field>
                        <Field label={repeat === "ONCE" ? "Day" : "First day"} htmlFor="startsOn" required error={errors.startsOn?.message}>
                            <input id="startsOn" type="date" {...register("startsOn")} className={cn(inputClass, "h-10")} />
                        </Field>
                        {repeat === "WEEKLY" && (
                            <>
                                <Field label="On" required error={errors.weekdays?.message}>
                                    <Controller control={control} name="weekdays" render={({ field }) => <Chips value={field.value} onChange={field.onChange} options={DAY_SHORT.map((label, value) => ({ value, label }))} />} />
                                </Field>
                                <Field label="Last day" htmlFor="endsOn" required error={errors.endsOn?.message} hint="At most one year">
                                    <input id="endsOn" type="date" {...register("endsOn")} aria-invalid={!!errors.endsOn} className={cn(inputClass, "h-10")} />
                                </Field>
                            </>
                        )}
                        <Field label="Starts at" htmlFor="startTime" required error={errors.startTime?.message}>
                            <input id="startTime" type="time" {...register("startTime")} className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="Length (minutes)" htmlFor="durationMinutes" error={errors.durationMinutes?.message}>
                            <input id="durationMinutes" type="number" step={15} {...register("durationMinutes", { valueAsNumber: true })} className={cn(inputClass, "h-10")} />
                        </Field>
                    </div>
                </FormSection>

                {/* ---------- Seats ---------- */}
                <FormSection icon={Users} title="Seats">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Seats" htmlFor="capacity" error={errors.capacity?.message} hint="When it is full residents join a waitlist">
                            <input id="capacity" type="number" {...register("capacity", { valueAsNumber: true })} aria-invalid={!!errors.capacity} className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="Price (QAR)" htmlFor="price" error={errors.price?.message} hint="Empty = free. Recorded only — no online payment yet">
                            <input id="price" inputMode="decimal" {...register("price")} className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="Book and cancel until … hours before" htmlFor="cutoffHours" error={errors.cutoffHours?.message}>
                            <input id="cutoffHours" type="number" {...register("cutoffHours", { valueAsNumber: true })} className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="Status" htmlFor="status" hint="Inactive = no new bookings">
                            <select id="status" {...register("status")} className={cn(inputClass, "h-10")}>
                                <option value="ACTIVE">Active</option>
                                <option value="INACTIVE">Inactive</option>
                            </select>
                        </Field>
                    </div>
                    <Field label="Only for card tiers" hint="None chosen = every resident, also without a card">
                        <Controller control={control} name="tierIds" render={({ field }) => <Chips value={field.value} onChange={field.onChange} options={options.tiers.map((t) => ({ value: t.id, label: t.name }))} />} />
                    </Field>
                </FormSection>

                {/* ---------- Clash warning ---------- */}
                {seen && (
                    <div role="alert" className="space-y-2 rounded-control border border-warning-line bg-warning-soft p-4 text-small text-warning-ink">
                        <p className="flex items-center gap-2 font-semibold">
                            <TriangleAlert className="size-4" /> This area already has {seen.clashes.length} facility booking(s) at these times
                        </p>
                        <ClashList clashes={seen.clashes} />
                        <p>Nothing is cancelled or closed by itself. Save anyway, or change the time or the place.</p>
                    </div>
                )}
            </div>
            <DialogFooter label={seen ? "Save Anyway" : item ? "Save Changes" : "Add Class"} pending={isSubmitting} error={errors.root?.message} onClose={onClose} />
        </form>
    );
}
