"use client";
/**
 * File: features/facilities/components/facility-form.tsx
 * Purpose: Add / Edit Facility form (one form for both — pass "facility" to edit): the facility (name, kind, status), where
 *          (building, and optionally a common area — its level is filled in), how it is booked (capacity: 1 = exclusive,
 *          more = shared places; fixed slots or free times; shortest / longest; guests; approval), the opening hours per
 *          weekday (company time zone, "Copy Sunday to every day"), the booking rules (notice, days ahead, cancel cut-off,
 *          limits per unit, who may book) and the fee / deposit (recorded only — payments come later).
 *          Changing the rules never changes existing bookings. The API checks everything again.
 */
import { useMemo } from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarClock, Check, Clock, Copy, Loader2, MapPin, ScrollText, Settings2, Wallet } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import FormSection from "@/components/ui/form/form-section";
import Switch from "@/components/ui/form/switch";
import { cn } from "@/lib/utils";
import { createFacility, updateFacility } from "../actions";
import { EMPTY_FACILITY_VALUES, toFacilityFormValues, toFacilityPayload } from "../payload";
import { facilityFormSchema, type FacilityFormValues } from "../schema";
import { timeSteps } from "../slots";
import { durationText, KIND_OPTIONS, RESIDENT_TYPE_LABEL } from "../tones";
import { RESIDENT_TYPES, type Facility, type FacilityFormOptions } from "../types";

type FacilityFormProps = {
    options: FacilityFormOptions;
    facility?: Facility; // given → Edit mode
    onCancel: () => void;
    onSaved: (message: string) => void;
};

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const SLOT_CHOICES = [30, 45, 60, 90, 120, 180, 240];
const LENGTH_CHOICES = [15, 30, 45, 60, 90, 120, 150, 180, 240, 300, 360, 480, 720];
const STARTS = timeSteps();
const ENDS = timeSteps(true);

export default function FacilityForm({ options, facility, onCancel, onSaved }: FacilityFormProps) {
    const {
        register,
        control,
        handleSubmit,
        setValue,
        getValues,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<FacilityFormValues>({
        resolver: zodResolver(facilityFormSchema),
        mode: "onTouched",
        defaultValues: facility ? toFacilityFormValues(facility) : EMPTY_FACILITY_VALUES,
    });
    const { fields: days } = useFieldArray({ control, name: "hours" });
    const [buildingId, unitId, mode, capacity, slotMinutes, hours] = useWatch({ control, name: ["buildingId", "unitId", "mode", "capacity", "slotMinutes", "hours"] });

    // Levels and free common areas of the chosen building (an area that already has another facility is left out)
    const levels = useMemo(() => options.levels.filter((l) => l.buildingId === buildingId), [options.levels, buildingId]);
    const areas = useMemo(() => options.areas.filter((a) => a.buildingId === buildingId && (!a.facilityId || a.facilityId === facility?.id)), [options.areas, buildingId, facility?.id]);
    const levelName = (id: string) => options.levels.find((l) => l.id === id)?.code ?? "";

    // Longest booking choices: whole slots (SLOTS) or the fixed list (FLEXIBLE)
    const maxChoices = mode === "SLOTS" && Number(slotMinutes) ? [1, 2, 3, 4, 6, 8].map((n) => n * Number(slotMinutes)).filter((m) => m <= 1440) : LENGTH_CHOICES;

    // A new building clears the place; a common area sets its level
    const changeBuilding = (id: string) => {
        setValue("buildingId", id, { shouldValidate: true });
        setValue("levelId", "");
        setValue("unitId", "");
    };
    const changeArea = (id: string) => {
        setValue("unitId", id);
        setValue("levelId", options.areas.find((a) => a.id === id)?.levelId ?? getValues("levelId"));
    };

    // "Copy Sunday to every day"
    const copyFirstDay = () => {
        const first = getValues("hours.0");
        for (let i = 1; i < 7; i++) setValue(`hours.${i}`, { ...first }, { shouldValidate: true });
    };

    // Save (create or update); API errors go to the footer
    const onSubmit = async (values: FacilityFormValues) => {
        const payload = toFacilityPayload(values);
        if (facility) {
            const result = await updateFacility(facility.id, payload);
            if (!result.ok) return setError("root", { message: result.error });
            return onSaved(`${facility.code} saved`);
        }
        const result = await createFacility(payload);
        if (!result.ok) return setError("root", { message: result.error });
        onSaved(`${result.data.code} added`);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex max-h-[calc(90vh-80px)] flex-col">
            <div className="flex-1 space-y-8 overflow-y-auto p-6">
                {/* ---------- Facility ---------- */}
                <FormSection icon={Settings2} title="Facility">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Name" htmlFor="name" required error={errors.name?.message}>
                            <input id="name" {...register("name")} placeholder="e.g. Gym, Rooftop BBQ" aria-invalid={!!errors.name} className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="Arabic name" htmlFor="nameAr" error={errors.nameAr?.message}>
                            <input id="nameAr" dir="rtl" {...register("nameAr")} className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="Kind" htmlFor="kind" required>
                            <select id="kind" {...register("kind")} className={cn(inputClass, "h-10")}>
                                {KIND_OPTIONS.map((k) => (
                                    <option key={k.value} value={k.value}>
                                        {k.label}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field label="Status" htmlFor="status" hint="Inactive = no new bookings (existing ones stay)">
                            <select id="status" {...register("status")} className={cn(inputClass, "h-10")}>
                                <option value="ACTIVE">Active — taking bookings</option>
                                <option value="INACTIVE">Inactive</option>
                            </select>
                        </Field>
                    </div>
                </FormSection>

                {/* ---------- Where ---------- */}
                <FormSection icon={MapPin} title="Where">
                    <div className="grid gap-4 sm:grid-cols-3">
                        <Field label="Building" htmlFor="buildingId" required error={errors.buildingId?.message} hint={facility ? "Can't change once it has bookings" : undefined}>
                            <select id="buildingId" value={buildingId} onChange={(e) => changeBuilding(e.target.value)} aria-invalid={!!errors.buildingId} className={cn(inputClass, "h-10")}>
                                <option value="">Select a building</option>
                                {options.buildings.map((b) => (
                                    <option key={b.id} value={b.id}>
                                        {b.code} — {b.name}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field label="Common area" htmlFor="unitId" hint="Optional — the area unit it occupies">
                            <select id="unitId" value={unitId} onChange={(e) => changeArea(e.target.value)} disabled={!buildingId} className={cn(inputClass, "h-10")}>
                                <option value="">None (a building space)</option>
                                {areas.map((a) => (
                                    <option key={a.id} value={a.id}>
                                        {a.number} · {levelName(a.levelId)}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field label="Level" htmlFor="levelId" hint={unitId ? "From the common area" : "Optional"}>
                            <select id="levelId" {...register("levelId")} disabled={!buildingId || !!unitId} className={cn(inputClass, "h-10")}>
                                <option value="">—</option>
                                {levels.map((l) => (
                                    <option key={l.id} value={l.id}>
                                        {l.code} · {l.name}
                                    </option>
                                ))}
                            </select>
                        </Field>
                    </div>
                </FormSection>

                {/* ---------- How it is booked ---------- */}
                <FormSection icon={CalendarClock} title="How it is booked">
                    <div className="grid gap-4 sm:grid-cols-3">
                        <Field label="Capacity" htmlFor="capacity" required error={errors.capacity?.message} hint={Number(capacity) <= 1 ? "1 = exclusive: one booking at a time" : "Shared: each booking uses 1 + its guests"}>
                            <input id="capacity" inputMode="numeric" {...register("capacity")} className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="Guests per booking" htmlFor="maxGuests" error={errors.maxGuests?.message}>
                            <input id="maxGuests" inputMode="numeric" {...register("maxGuests")} className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="Booking times" htmlFor="mode">
                            <select id="mode" {...register("mode")} className={cn(inputClass, "h-10")}>
                                <option value="SLOTS">Fixed slots</option>
                                <option value="FLEXIBLE">Free start / end (15-min steps)</option>
                            </select>
                        </Field>
                        {mode === "SLOTS" ? (
                            <Field label="Slot length" htmlFor="slotMinutes" required error={errors.slotMinutes?.message} hint="Slots start at the opening time">
                                <select id="slotMinutes" {...register("slotMinutes")} className={cn(inputClass, "h-10")}>
                                    {SLOT_CHOICES.map((m) => (
                                        <option key={m} value={m}>
                                            {durationText(m)}
                                        </option>
                                    ))}
                                </select>
                            </Field>
                        ) : (
                            <Field label="Shortest booking" htmlFor="minMinutes" error={errors.minMinutes?.message}>
                                <select id="minMinutes" {...register("minMinutes")} className={cn(inputClass, "h-10")}>
                                    {LENGTH_CHOICES.map((m) => (
                                        <option key={m} value={m}>
                                            {durationText(m)}
                                        </option>
                                    ))}
                                </select>
                            </Field>
                        )}
                        <Field label="Longest booking" htmlFor="maxMinutes" required error={errors.maxMinutes?.message}>
                            <select id="maxMinutes" {...register("maxMinutes")} className={cn(inputClass, "h-10")}>
                                {maxChoices.map((m) => (
                                    <option key={m} value={m}>
                                        {durationText(m)}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <div className="flex items-end">
                            <Controller
                                control={control}
                                name="requiresApproval"
                                render={({ field }) => <Switch checked={field.value} onChange={field.onChange} label="Needs approval" description="Residents' bookings wait for the office" />}
                            />
                        </div>
                    </div>
                </FormSection>

                {/* ---------- Opening hours ---------- */}
                <FormSection icon={Clock} title="Opening hours (company time zone)">
                    <div className="space-y-2">
                        {days.map((d, i) => (
                            <div key={d.id} className="grid grid-cols-[110px_auto_1fr_1fr] items-center gap-3">
                                <span className="text-small font-medium text-ink">{WEEKDAYS[i]}</span>
                                <label className="flex items-center gap-2 text-small text-ink-2">
                                    <input type="checkbox" {...register(`hours.${i}.open`)} className="size-4 accent-primary-600" /> Open
                                </label>
                                <select aria-label={`${WEEKDAYS[i]} opens`} {...register(`hours.${i}.from`)} disabled={!hours[i]?.open} className={cn(inputClass, "h-9")}>
                                    {STARTS.map((t) => (
                                        <option key={t} value={t}>
                                            {t}
                                        </option>
                                    ))}
                                </select>
                                <select aria-label={`${WEEKDAYS[i]} closes`} {...register(`hours.${i}.to`)} disabled={!hours[i]?.open} className={cn(inputClass, "h-9", errors.hours?.[i]?.to && "border-danger")}>
                                    {ENDS.map((t) => (
                                        <option key={t} value={t}>
                                            {t}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        ))}
                        {errors.hours?.root?.message || errors.hours?.message ? <p className="text-small text-danger">{errors.hours?.root?.message ?? errors.hours?.message}</p> : null}
                        {errors.hours?.some?.((h) => h?.to) && <p className="text-small text-danger">Each open day must close after it opens.</p>}
                        <button type="button" onClick={copyFirstDay} className="inline-flex h-8 items-center gap-2 rounded-control border border-border px-3 text-small font-medium text-ink-2 hover:bg-bg">
                            <Copy className="size-3.5" /> Copy Sunday to every day
                        </button>
                    </div>
                </FormSection>

                {/* ---------- Booking rules ---------- */}
                <FormSection icon={ScrollText} title="Booking rules">
                    <div className="grid gap-4 sm:grid-cols-3">
                        <Field label="Book at least … hours ahead" htmlFor="minNoticeHours" error={errors.minNoticeHours?.message}>
                            <input id="minNoticeHours" inputMode="numeric" {...register("minNoticeHours")} className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="Book at most … days ahead" htmlFor="maxAdvanceDays" error={errors.maxAdvanceDays?.message}>
                            <input id="maxAdvanceDays" inputMode="numeric" {...register("maxAdvanceDays")} className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="Residents cancel until … hours before" htmlFor="cancelCutoffHours" error={errors.cancelCutoffHours?.message}>
                            <input id="cancelCutoffHours" inputMode="numeric" {...register("cancelCutoffHours")} className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="Bookings per unit per day" htmlFor="maxPerDay" error={errors.maxPerDay?.message} hint="Empty = no limit">
                            <input id="maxPerDay" inputMode="numeric" {...register("maxPerDay")} className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="Bookings per unit per week" htmlFor="maxPerWeek" error={errors.maxPerWeek?.message} hint="Week start: General settings">
                            <input id="maxPerWeek" inputMode="numeric" {...register("maxPerWeek")} className={cn(inputClass, "h-10")} />
                        </Field>
                    </div>

                    {/* Who may book: toggle chips */}
                    <Controller
                        control={control}
                        name="allowedTypes"
                        render={({ field }) => (
                            <Field label="Who may book" htmlFor="allowedTypes" required error={errors.allowedTypes?.message} hint="Current residents of this building only">
                                <div id="allowedTypes" className="flex flex-wrap gap-2">
                                    {RESIDENT_TYPES.map((t) => {
                                        const on = field.value.includes(t);
                                        return (
                                            <button
                                                key={t}
                                                type="button"
                                                aria-pressed={on}
                                                onClick={() => field.onChange(on ? field.value.filter((x) => x !== t) : [...field.value, t])}
                                                className={cn(
                                                    "inline-flex h-8 items-center gap-1 rounded-full border px-3 text-small font-medium",
                                                    on ? "border-primary-500 bg-primary-50 text-primary-700" : "border-border bg-surface text-ink-2 hover:border-primary-500"
                                                )}
                                            >
                                                {on && <Check className="size-3.5" />}
                                                {RESIDENT_TYPE_LABEL[t]}
                                            </button>
                                        );
                                    })}
                                </div>
                            </Field>
                        )}
                    />

                    <Field label="Rules shown to residents" htmlFor="rulesText" error={errors.rulesText?.message}>
                        <textarea id="rulesText" rows={3} {...register("rulesText")} placeholder="e.g. No glass by the pool. Children under 12 with an adult." className={cn(inputClass, "py-2")} />
                    </Field>
                    <Field label="Description" htmlFor="description" error={errors.description?.message}>
                        <textarea id="description" rows={2} {...register("description")} className={cn(inputClass, "py-2")} />
                    </Field>
                </FormSection>

                {/* ---------- Fee ---------- */}
                <FormSection icon={Wallet} title="Fee and deposit (recorded only — payments come later)">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Fee per booking (QAR)" htmlFor="fee" error={errors.fee?.message}>
                            <input id="fee" inputMode="decimal" {...register("fee")} placeholder="Empty = free" className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="Deposit (QAR)" htmlFor="deposit" error={errors.deposit?.message}>
                            <input id="deposit" inputMode="decimal" {...register("deposit")} className={cn(inputClass, "h-10")} />
                        </Field>
                    </div>
                </FormSection>
            </div>

            {/* ---------- Footer ---------- */}
            <div className="flex items-center justify-end gap-2 border-t border-border bg-bg/60 px-6 py-4">
                {errors.root && <p role="alert" className="me-auto text-small font-medium text-danger">{errors.root.message}</p>}
                <button type="button" onClick={onCancel} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                    Cancel
                </button>
                <button type="submit" disabled={isSubmitting} className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60">
                    {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                    {facility ? "Save Changes" : "Add Facility"}
                </button>
            </div>
        </form>
    );
}
