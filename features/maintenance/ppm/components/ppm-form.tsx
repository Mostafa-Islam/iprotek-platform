"use client";
/**
 * File: features/maintenance/ppm/components/ppm-form.tsx
 * Purpose: Add / Edit PPM plan form (one form for both). Sections:
 *          Plan Details (title, description, PM category, work-order category, priority, estimated time),
 *          Location & Assets (core LocationPicker + the building's assets; with several assets: one work order
 *          per asset or one for all), Assignment (named staff or a skill), Checklist (add / remove / reorder),
 *          Schedule (frequency preset or "every N", start / end, create N days before) with a preview of the
 *          next 3 due dates. Lists come from GET /ppm/form-options (already limited to the user's scope).
 */
import { useMemo } from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowDown, ArrowUp, CalendarClock, ClipboardList, ListChecks, Loader2, MapPin, Plus, Trash2, Users } from "lucide-react";
import Badge from "@/components/ui/badge";
import Field, { inputClass } from "@/components/ui/form/field";
import FormSection from "@/components/ui/form/form-section";
import LocationPicker, { type LocationValue } from "@/features/locations/components/location-picker";
import { avatarColor, formatDate, initials } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ASSET_STATUS_LABEL } from "../../tones";
import type { AssetStatus } from "../../types";
import { WO_PRIORITY_OPTIONS } from "../../work-orders/tones";
import { createPpmPlan, updatePpmPlan } from "../actions";
import { emptyPpmValues, toPpmFormValues, toPpmPayload, type PpmPreset } from "../payload";
import { addDays, frequencyLabel, isoDate, parseDate, upcoming } from "../schedule";
import { frequencyOf, ppmFormSchema, type PpmFormValues } from "../schema";
import { CUSTOM_UNITS, FREQUENCY_PRESETS } from "../tones";
import type { PpmFormOptions, PpmPlan } from "../types";

type PpmFormProps = {
    options: PpmFormOptions;
    today: string;              // company "today" (preview + default start date)
    plan?: PpmPlan;             // given → Edit mode
    preset?: PpmPreset;         // Add from the asset page
    onCancel: () => void;
    onSaved: (values: PpmFormValues, planNumber?: string) => void; // planNumber only after creating
};

// Assets that still get maintenance (others are skipped by the generator)
const SERVICEABLE = ["ACTIVE", "UNDER_MAINTENANCE"];

export default function PpmForm({ options, today, plan, preset, onCancel, onSaved }: PpmFormProps) {
    const {
        register,
        control,
        handleSubmit,
        setValue,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<PpmFormValues>({
        resolver: zodResolver(ppmFormSchema),
        mode: "onTouched",
        defaultValues: plan ? toPpmFormValues(plan) : emptyPpmValues(today, preset),
    });
    const tasks = useFieldArray({ control, name: "tasks" });

    // Live values
    const [buildingId, levelId, unitId, assetIds, workOrderMode, assignmentMode, skill] = useWatch({
        control,
        name: ["buildingId", "levelId", "unitId", "assetIds", "workOrderMode", "assignmentMode", "skill"],
    });
    const [presetValue, customUnit, interval, startDate, endDate, leadDays] = useWatch({ control, name: ["preset", "customUnit", "interval", "startDate", "endDate", "leadDays"] });

    const buildingAssets = options.assets.filter((a) => a.buildingId === buildingId);
    // Staff who work in the building first, then the others
    const staffList = [...options.staff].sort((a, b) => Number(b.buildingIds.includes(buildingId)) - Number(a.buildingIds.includes(buildingId)) || a.name.localeCompare(b.name));
    const skillStaff = options.staff.filter((s) => s.skills.includes(skill) && s.buildingIds.includes(buildingId));

    // Picker change: a new building → assets must be chosen again
    const setPlace = (next: LocationValue) => {
        if (next.buildingId !== buildingId) setValue("assetIds", []);
        setValue("buildingId", next.buildingId, { shouldValidate: true, shouldDirty: true });
        setValue("levelId", next.levelId, { shouldDirty: true });
        setValue("unitId", next.unitId, { shouldDirty: true });
    };

    // Next 3 due dates from today (or the start date) + when each work order is created
    const preview = useMemo(() => {
        const { unit, interval: every } = frequencyOf({ preset: presetValue, customUnit, interval });
        if (!startDate || every < 1) return [];
        const schedule = { frequencyUnit: unit, interval: every, startDate: parseDate(startDate) };
        const from = parseDate(startDate > today ? startDate : today);
        return upcoming(schedule, from, 3, endDate ? parseDate(endDate) : null).map((due) => ({
            due: isoDate(due),
            createOn: isoDate(addDays(due, -(Number(leadDays) || 0))),
            label: frequencyLabel(unit, every),
        }));
    }, [presetValue, customUnit, interval, startDate, endDate, leadDays, today]);

    // Save (create or update); API errors go to the footer
    const onSubmit = async (values: PpmFormValues) => {
        const payload = toPpmPayload(values);
        if (plan) {
            const result = await updatePpmPlan(plan.id, payload);
            if (!result.ok) return setError("root", { message: result.error });
            return onSaved(values);
        }
        const result = await createPpmPlan(payload);
        if (!result.ok) return setError("root", { message: result.error });
        onSaved(values, result.data.planNumber);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex max-h-[calc(90vh-80px)] flex-col">
            <div className="flex-1 space-y-8 overflow-y-auto p-6">
                {/* ---------- Plan details ---------- */}
                <FormSection icon={ClipboardList} title="Plan Details">
                    <div className="grid gap-4 sm:grid-cols-3">
                        <Field label="Plan No." htmlFor="planNumber" hint={plan ? undefined : "Given automatically when saved"}>
                            <input id="planNumber" value={plan?.planNumber ?? "Auto-generated"} readOnly className={cn(inputClass, "h-10 cursor-not-allowed bg-bg font-mono text-ink-3")} />
                        </Field>
                        <Field label="Title" htmlFor="title" required error={errors.title?.message} className="sm:col-span-2">
                            <input id="title" {...register("title")} aria-invalid={!!errors.title} placeholder="e.g. Monthly chiller service" className={cn(inputClass, "h-10")} />
                        </Field>
                    </div>
                    <Field label="Description" htmlFor="description" error={errors.description?.message} hint="Copied into every work order">
                        <textarea id="description" rows={2} {...register("description")} placeholder="What the visit covers" className={cn(inputClass, "py-2")} />
                    </Field>
                    <div className="grid gap-4 sm:grid-cols-4">
                        <Field label="PM Category" htmlFor="categoryId" required error={errors.categoryId?.message}>
                            <select id="categoryId" {...register("categoryId")} aria-invalid={!!errors.categoryId} className={cn(inputClass, "h-10")}>
                                <option value="">Select…</option>
                                {options.pmCategories.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.name}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field label="Work-Order Category" htmlFor="workOrderCategoryId" hint="Copied to the work orders">
                            <select id="workOrderCategoryId" {...register("workOrderCategoryId")} className={cn(inputClass, "h-10")}>
                                <option value="">No category</option>
                                {options.workOrderCategories.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.name}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field label="Priority" htmlFor="priority">
                            <select id="priority" {...register("priority")} className={cn(inputClass, "h-10")}>
                                <option value="">No priority</option>
                                {WO_PRIORITY_OPTIONS.map((p) => (
                                    <option key={p.value} value={p.value}>
                                        {p.label}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field label="Estimated time (min)" htmlFor="estimatedMinutes" error={errors.estimatedMinutes?.message}>
                            <input id="estimatedMinutes" inputMode="numeric" {...register("estimatedMinutes")} placeholder="e.g. 90" className={cn(inputClass, "h-10")} />
                        </Field>
                    </div>
                </FormSection>

                {/* ---------- Location + assets ---------- */}
                <FormSection icon={MapPin} title="Location & Assets">
                    <LocationPicker
                        buildings={options.buildings}
                        levels={options.levels}
                        units={options.units}
                        value={{ buildingId, levelId, unitId }}
                        onChange={setPlace}
                        errors={{ buildingId: errors.buildingId?.message }}
                        allowAreas
                    />
                    <Controller
                        control={control}
                        name="assetIds"
                        render={({ field }) => (
                            <Field label={`Assets (${field.value.length})`} hint={buildingId ? "Optional — leave empty for a visit to the place itself" : "Select a building first"}>
                                <div className="grid max-h-48 gap-1 overflow-y-auto rounded-control border border-border p-2 sm:grid-cols-2">
                                    {buildingAssets.map((a) => (
                                        <label key={a.id} className="flex items-center gap-2 rounded px-2 py-1.5 text-small hover:bg-primary-50">
                                            <input
                                                type="checkbox"
                                                className="size-4 accent-primary-600"
                                                checked={field.value.includes(a.id)}
                                                onChange={(e) => field.onChange(e.target.checked ? [...field.value, a.id] : field.value.filter((id) => id !== a.id))}
                                            />
                                            <span className="min-w-0 truncate">
                                                <span className="font-mono text-ink-2">{a.assetCode}</span> — {a.name}
                                            </span>
                                            {!SERVICEABLE.includes(a.status) && <Badge tone="warning">{ASSET_STATUS_LABEL[a.status as AssetStatus] ?? a.status}</Badge>}
                                        </label>
                                    ))}
                                    {buildingId && buildingAssets.length === 0 && <p className="p-2 text-small text-ink-3">No assets in this building.</p>}
                                </div>
                            </Field>
                        )}
                    />

                    {/* Step 35: inside an apartment / office → book a visit with the resident for each work order */}
                    {unitId && options.units.find((u) => u.id === unitId)?.category === "unit" && (
                        <label className="flex items-start gap-2 rounded-control border border-border p-3 text-small text-ink-2">
                            <input type="checkbox" {...register("needsAppointment")} className="mt-0.5 size-4 accent-primary-600" />
                            <span>
                                <span className="font-medium text-ink">Needs a tenant appointment</span>
                                <span className="block text-caption text-ink-3">
                                    Each work order gets a visit to book with the unit&apos;s current resident (Appointments → To book). An empty unit gets none.
                                    {assetIds.length > 1 && workOrderMode === "PER_ASSET" ? " Tip: choose “One work order for all assets” so the resident gets one visit." : ""}
                                </span>
                            </span>
                        </label>
                    )}

                    {/* Several assets → one work order each, or one for all */}
                    {assetIds.length > 1 && (
                        <div className="space-y-2">
                            <div className="flex flex-wrap gap-2">
                                {(["PER_ASSET", "SINGLE"] as const).map((m) => (
                                    <label key={m} className={cn("inline-flex h-9 cursor-pointer items-center gap-2 rounded-control border px-3 text-small font-medium", workOrderMode === m ? "border-primary-500 bg-primary-50 text-primary-700" : "border-border text-ink-2")}>
                                        <input type="radio" value={m} {...register("workOrderMode")} className="sr-only" />
                                        {m === "PER_ASSET" ? "One work order per asset" : "One work order for all assets"}
                                    </label>
                                ))}
                            </div>
                            <p className="text-caption text-ink-3">
                                {workOrderMode === "PER_ASSET"
                                    ? `${assetIds.length} assets = ${assetIds.length} work orders each time (each asset keeps its own history).`
                                    : `1 work order each time, listing all ${assetIds.length} assets.`}{" "}
                                Out-of-service assets are skipped.
                            </p>
                        </div>
                    )}
                </FormSection>

                {/* ---------- Assignment ---------- */}
                <FormSection icon={Users} title="Assignment">
                    <div className="flex flex-wrap gap-2">
                        {(["STAFF", "SKILL"] as const).map((m) => (
                            <label key={m} className={cn("inline-flex h-9 cursor-pointer items-center gap-2 rounded-control border px-3 text-small font-medium", assignmentMode === m ? "border-primary-500 bg-primary-50 text-primary-700" : "border-border text-ink-2")}>
                                <input type="radio" value={m} {...register("assignmentMode")} className="sr-only" />
                                {m === "STAFF" ? "Named staff" : "By skill"}
                            </label>
                        ))}
                    </div>

                    {assignmentMode === "STAFF" ? (
                        <Controller
                            control={control}
                            name="assigneeIds"
                            render={({ field }) => (
                                <div className="grid max-h-56 gap-1 overflow-y-auto rounded-control border border-border p-2 sm:grid-cols-2">
                                    {staffList.map((s) => (
                                        <label key={s.id} className="flex items-center gap-2 rounded px-2 py-1.5 text-small hover:bg-primary-50">
                                            <input
                                                type="checkbox"
                                                className="size-4 accent-primary-600"
                                                checked={field.value.includes(s.id)}
                                                onChange={(e) => field.onChange(e.target.checked ? [...field.value, s.id] : field.value.filter((id) => id !== s.id))}
                                            />
                                            <span className={cn("grid size-6 shrink-0 place-items-center rounded-full text-[10px] font-semibold text-white", avatarColor(s.name))}>{initials(s.name)}</span>
                                            <span className="min-w-0">
                                                <span className="block truncate font-medium text-ink">{s.name}</span>
                                                <span className="block truncate text-caption text-ink-3">
                                                    {s.jobTitle} • {s.skills.join(", ") || "No skills"}
                                                    {buildingId && !s.buildingIds.includes(buildingId) && " • other buildings"}
                                                </span>
                                            </span>
                                        </label>
                                    ))}
                                </div>
                            )}
                        />
                    ) : (
                        <Field
                            label="Skill"
                            htmlFor="skill"
                            required
                            error={errors.skill?.message}
                            hint={
                                skill && buildingId
                                    ? `${skillStaff.length} active staff with this skill work in the building — each work order goes to the one with the fewest open work orders`
                                    : "Each work order goes to the least-busy active staff member with this skill in the building"
                            }
                        >
                            <select id="skill" {...register("skill")} aria-invalid={!!errors.skill} className={cn(inputClass, "h-10 sm:w-64")}>
                                <option value="">Select…</option>
                                {options.skills.map((s) => (
                                    <option key={s} value={s}>
                                        {s}
                                    </option>
                                ))}
                            </select>
                        </Field>
                    )}
                    {errors.assigneeIds && <p className="text-caption text-danger-ink">{errors.assigneeIds.message}</p>}
                </FormSection>

                {/* ---------- Checklist ---------- */}
                <FormSection icon={ListChecks} title={`Checklist (${tasks.fields.length})`}>
                    <p className="text-small text-ink-3">Copied into every work order. The technician ticks each item before completing.</p>
                    <ol className="space-y-2">
                        {tasks.fields.map((t, i) => (
                            <li key={t.id} className="flex items-start gap-2">
                                <span className="mt-2.5 w-6 shrink-0 text-end text-small text-ink-3">{i + 1}.</span>
                                <div className="flex-1">
                                    <input
                                        aria-label={`Checklist item ${i + 1}`}
                                        {...register(`tasks.${i}.title`)}
                                        aria-invalid={!!errors.tasks?.[i]?.title}
                                        placeholder="e.g. Check refrigerant pressure"
                                        className={cn(inputClass, "h-10")}
                                    />
                                    {errors.tasks?.[i]?.title && <p className="mt-1 text-caption text-danger-ink">{errors.tasks[i]?.title?.message}</p>}
                                </div>
                                <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => tasks.move(i, i - 1)} className="grid size-10 place-items-center rounded-control border border-border text-ink-2 hover:bg-bg disabled:opacity-40">
                                    <ArrowUp className="size-4" />
                                </button>
                                <button type="button" aria-label="Move down" disabled={i === tasks.fields.length - 1} onClick={() => tasks.move(i, i + 1)} className="grid size-10 place-items-center rounded-control border border-border text-ink-2 hover:bg-bg disabled:opacity-40">
                                    <ArrowDown className="size-4" />
                                </button>
                                <button type="button" aria-label="Remove" onClick={() => tasks.remove(i)} className="grid size-10 place-items-center rounded-control border border-border text-danger-ink hover:bg-danger-soft">
                                    <Trash2 className="size-4" />
                                </button>
                            </li>
                        ))}
                    </ol>
                    {tasks.fields.length < 50 && (
                        <button type="button" onClick={() => tasks.append({ title: "" })} className="inline-flex h-9 items-center gap-2 rounded-control border border-border bg-surface px-3 text-small font-medium text-ink-2 hover:bg-bg">
                            <Plus className="size-4" />
                            Add item
                        </button>
                    )}
                </FormSection>

                {/* ---------- Schedule ---------- */}
                <FormSection icon={CalendarClock} title="Schedule">
                    <div className="grid gap-4 sm:grid-cols-3">
                        <Field label="Frequency" htmlFor="preset" required>
                            <select id="preset" {...register("preset")} className={cn(inputClass, "h-10")}>
                                {FREQUENCY_PRESETS.map((p) => (
                                    <option key={p.value} value={p.value}>
                                        {p.label}
                                    </option>
                                ))}
                                <option value="custom">Every N days / weeks / months</option>
                            </select>
                        </Field>
                        {presetValue === "custom" && (
                            <Field label="Every" htmlFor="interval" required error={errors.interval?.message} className="sm:col-span-2">
                                <div className="flex gap-2">
                                    <input id="interval" inputMode="numeric" {...register("interval")} aria-invalid={!!errors.interval} className={cn(inputClass, "h-10 w-24")} />
                                    <select aria-label="Unit" {...register("customUnit")} className={cn(inputClass, "h-10 w-40")}>
                                        {CUSTOM_UNITS.map((u) => (
                                            <option key={u.value} value={u.value}>
                                                {u.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </Field>
                        )}
                    </div>
                    <div className="grid gap-4 sm:grid-cols-3">
                        <Field label="Start date (first due date)" htmlFor="startDate" required error={errors.startDate?.message}>
                            <input id="startDate" type="date" {...register("startDate")} aria-invalid={!!errors.startDate} className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="End date" htmlFor="endDate" error={errors.endDate?.message} hint="Optional — no due dates after it">
                            <input id="endDate" type="date" {...register("endDate")} aria-invalid={!!errors.endDate} className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="Create work order (days before due)" htmlFor="leadDays" required error={errors.leadDays?.message}>
                            <input id="leadDays" inputMode="numeric" {...register("leadDays")} aria-invalid={!!errors.leadDays} className={cn(inputClass, "h-10")} />
                        </Field>
                    </div>

                    {/* Preview of the next due dates (same maths as the API) */}
                    <div className="rounded-control border border-primary-100 bg-primary-50/60 p-4">
                        <p className="mb-2 text-small font-semibold text-primary-700">{preview[0]?.label ?? "Schedule"} — next due dates</p>
                        {preview.length ? (
                            <ul className="space-y-1 text-small text-ink-2">
                                {preview.map((p) => (
                                    <li key={p.due}>
                                        <span className="font-medium text-ink">{formatDate(p.due)}</span> · work order created {formatDate(p.createOn)}
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="text-small text-ink-3">No due dates (check the frequency and the end date).</p>
                        )}
                        {plan && <p className="mt-2 text-caption text-ink-3">Changing the frequency or start date recalculates the next due date; existing work orders stay as they are.</p>}
                    </div>
                </FormSection>
            </div>

            {/* ---------- Footer ---------- */}
            <div className="flex items-center justify-end gap-2 border-t border-border bg-bg/60 px-6 py-4">
                {/* API error, e.g. "AST-00012 is not in this building" */}
                {errors.root && <p role="alert" className="me-auto text-small font-medium text-danger">{errors.root.message}</p>}

                <button type="button" onClick={onCancel} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                    Cancel
                </button>
                <button type="submit" disabled={isSubmitting} className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60">
                    {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                    {plan ? "Save Changes" : "Create Plan"}
                </button>
            </div>
        </form>
    );
}
