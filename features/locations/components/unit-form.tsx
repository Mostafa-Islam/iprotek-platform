"use client";
/**
 * File: features/locations/components/unit-form.tsx
 * Purpose: "Add Unit" bulk form in 2 steps (left steps menu):
 *   1) General — type, description, tags, building, levels, units per level
 *   2) Unit Information — built-up area, leasable, photos, floor plans
 * Validates with zod and previews the unit numbers that will be created. Numbers continue
 * each level's pattern (U-0304 → U-0305); an empty level gets "<building code>-<level code>NN".
 * Saves through the createUnits Server Action; API errors are shown in the footer.
 */
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Camera, ChevronLeft, ChevronRight, FileText, Hash, Loader2, MapPin } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import FileDrop from "@/components/ui/form/file-drop";
import Switch from "@/components/ui/form/switch";
import TagInput from "@/components/ui/form/tag-input";
import { cn } from "@/lib/utils";
import { createUnits } from "../actions";
import { planNewUnits, toCreateUnitsPayload } from "../payload";
import { UNIT_STEP1_FIELDS, UNIT_TYPES, unitFormSchema, type UnitFormInput, type UnitFormValues } from "../schema";
import type { Building, Level, Unit } from "../types";

// The two steps shown in the left menu
const STEPS = [
    { id: 0, label: "General", icon: Hash },
    { id: 1, label: "Unit Information", icon: FileText },
];

type UnitFormProps = {
    buildings: Building[];
    levels: Level[];
    units: Unit[];                      // existing units → next free numbers
    onCancel: () => void;
    onCreated: (count: number) => void; // called after a successful save
};

export default function UnitForm({ buildings, levels, units, onCancel, onCreated }: UnitFormProps) {
    const [step, setStep] = useState(0);

    // ---------- Form setup (zod validation, starting values) ----------
    const {
        register,
        control,
        handleSubmit,
        trigger,
        setValue,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<UnitFormInput, unknown, UnitFormValues>({
        resolver: zodResolver(unitFormSchema),
        mode: "onChange", // re-check each field as soon as its value changes (errors clear right away)
        defaultValues: {
            description: "",
            tags: [],
            buildingId: "",
            levelIds: [],
            unitsPerLevel: 1,
            leasable: true,
            photos: [],
            floorPlans: [],
        },
    });

    // Live values used for the level list and the preview
    const [type, buildingId, levelIds, unitsPerLevel, description] = useWatch({
        control,
        name: ["type", "buildingId", "levelIds", "unitsPerLevel", "description"],
    });

    // Levels of the chosen building only
    const building = buildings.find((b) => b.id === buildingId);
    const buildingLevels = levels.filter((l) => l.buildingId === buildingId);

    // Unit numbers that will be created (same list is sent to the API, so preview = result)
    const perLevel = Number.isFinite(unitsPerLevel) ? Math.min(Number(unitsPerLevel), 50) : 0;
    const planned = building ? planNewUnits({ type, levelIds: levelIds ?? [], perLevel }, building, levels, units) : [];
    const previewIds = planned.map((p) => p.number);

    // "Next": validate step 1 fields first
    const goNext = async () => {
        const ok = await trigger(UNIT_STEP1_FIELDS);
        if (ok) setStep(1);
    };

    // "Create": data is valid here — send the planned numbers to the API
    const onSubmit = async (values: UnitFormValues) => {
        const result = await createUnits(toCreateUnitsPayload(values, planned));

        // API error (e.g. "Unit numbers already used: …") → show it in the footer
        if (!result.ok) {
            setError("root", { message: result.error });
            return;
        }

        onCreated(result.data.count);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex h-[min(680px,calc(90vh-80px))]">
            {/* ---------- Left: steps menu ---------- */}
            <nav className="hidden w-56 shrink-0 border-e border-border bg-bg/60 p-3 sm:block">
                {STEPS.map((s) => (
                    <button
                        key={s.id}
                        type="button"
                        // Going forward needs validation; going back is always allowed
                        onClick={() => (s.id > step ? goNext() : setStep(s.id))}
                        className={cn(
                            "mb-1 flex w-full items-center gap-3 rounded-control px-3 py-2.5 text-start font-medium",
                            step === s.id ? "bg-primary-100 text-primary-700" : "text-ink-2 hover:bg-primary-50"
                        )}
                    >
                        <s.icon className="size-4" />
                        {s.label}
                    </button>
                ))}
            </nav>

            {/* ---------- Right: step content + footer ---------- */}
            <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex-1 space-y-5 overflow-y-auto p-6">
                    {/* ===== Step 1: General ===== */}
                    {step === 0 && (
                        <>
                            <div>
                                <h3 className="text-h3 font-semibold">General</h3>
                                <p className="text-small text-ink-2">Configure basic unit settings and location assignment</p>
                            </div>

                            {/* Unit type */}
                            <Field label="Unit Type" htmlFor="type" required error={errors.type?.message}>
                                <select id="type" {...register("type")} aria-invalid={!!errors.type} className={cn(inputClass, "h-10")} defaultValue="">
                                    <option value="" disabled>
                                        Select unit type
                                    </option>
                                    {UNIT_TYPES.map((t) => (
                                        <option key={t} value={t}>
                                            {t}
                                        </option>
                                    ))}
                                </select>
                            </Field>

                            {/* Description with character counter */}
                            <Field
                                label="Description"
                                htmlFor="description"
                                hint={`${description?.length ?? 0}/250`}
                                error={errors.description?.message}
                            >
                                <textarea id="description" rows={3} {...register("description")} aria-invalid={!!errors.description} className={cn(inputClass, "py-2")} />
                            </Field>

                            {/* Tags */}
                            <Field label="Tags" htmlFor="tags" hint="Add tags to categorize these units">
                                <Controller
                                    control={control}
                                    name="tags"
                                    render={({ field }) => <TagInput id="tags" value={field.value ?? []} onChange={field.onChange} />}
                                />
                            </Field>

                            <h4 className="pt-2 font-semibold">Level Assignment</h4>

                            {/* Building — changing it clears the chosen levels */}
                            <Field label="Building" htmlFor="buildingId" required error={errors.buildingId?.message}>
                                <select
                                    id="buildingId"
                                    {...register("buildingId", { onChange: () => setValue("levelIds", []) })}
                                    aria-invalid={!!errors.buildingId}
                                    className={cn(inputClass, "h-10")}
                                >
                                    <option value="">Select building</option>
                                    {buildings.map((b) => (
                                        <option key={b.id} value={b.id}>
                                            {b.name} ({b.code})
                                        </option>
                                    ))}
                                </select>
                            </Field>

                            {/* Levels of that building (checkbox list) */}
                            <Field label="Levels" required error={errors.levelIds?.message} hint={!buildingId ? "Choose a building first" : undefined}>
                                {buildingId && (
                                    <Controller
                                        control={control}
                                        name="levelIds"
                                        render={({ field }) => {
                                            const selected = field.value ?? [];
                                            const allSelected = selected.length === buildingLevels.length;
                                            return (
                                                <div className="rounded-control border border-border">
                                                    {/* Select all */}
                                                    <label className="flex items-center gap-2 border-b border-border bg-bg/60 px-3 py-2 text-small font-medium">
                                                        <input
                                                            type="checkbox"
                                                            className="size-4 accent-primary-600"
                                                            checked={allSelected}
                                                            onChange={() => field.onChange(allSelected ? [] : buildingLevels.map((l) => l.id))}
                                                        />
                                                        Select all ({buildingLevels.length})
                                                    </label>
                                                    {/* One checkbox per level */}
                                                    <div className="grid max-h-40 grid-cols-2 gap-1 overflow-y-auto p-2 sm:grid-cols-3">
                                                        {buildingLevels.map((l) => (
                                                            <label key={l.id} className="flex items-center gap-2 rounded px-2 py-1.5 text-small hover:bg-primary-50">
                                                                <input
                                                                    type="checkbox"
                                                                    className="size-4 accent-primary-600"
                                                                    checked={selected.includes(l.id)}
                                                                    onChange={(e) =>
                                                                        field.onChange(e.target.checked ? [...selected, l.id] : selected.filter((id) => id !== l.id))
                                                                    }
                                                                />
                                                                {l.name}
                                                            </label>
                                                        ))}
                                                    </div>
                                                </div>
                                            );
                                        }}
                                    />
                                )}
                            </Field>

                            {/* Units per level (valueAsNumber → number, empty → NaN → "Enter a number") */}
                            <Field label="Number of Units per Level" htmlFor="unitsPerLevel" required error={errors.unitsPerLevel?.message}>
                                <input
                                    id="unitsPerLevel"
                                    type="number"
                                    min={1}
                                    max={50}
                                    {...register("unitsPerLevel", { valueAsNumber: true })}
                                    aria-invalid={!!errors.unitsPerLevel}
                                    className={cn(inputClass, "h-10 max-w-48")}
                                />
                            </Field>

                            {/* Preview of the IDs that will be created */}
                            {previewIds.length > 0 && (
                                <div className="rounded-control border border-primary-100 bg-primary-50 px-4 py-3 text-small text-primary-700">
                                    Will create <b>{previewIds.length}</b> units:{" "}
                                    <span className="font-mono">
                                        {previewIds.slice(0, 4).join(", ")}
                                        {previewIds.length > 4 && ` … ${previewIds[previewIds.length - 1]}`}
                                    </span>
                                </div>
                            )}
                        </>
                    )}

                    {/* ===== Step 2: Unit information ===== */}
                    {step === 1 && (
                        <>
                            <div>
                                <h3 className="text-h3 font-semibold">Unit Information</h3>
                                <p className="text-small text-ink-2">These settings apply to all generated units</p>
                            </div>

                            {/* Built-up area (optional; empty → undefined) */}
                            <Field label="Built-up Area (m²)" htmlFor="builtUpArea" error={errors.builtUpArea?.message}>
                                <input
                                    id="builtUpArea"
                                    type="number"
                                    step="0.01"
                                    {...register("builtUpArea", { setValueAs: (v) => (v === "" ? undefined : Number(v)) })}
                                    aria-invalid={!!errors.builtUpArea}
                                    className={cn(inputClass, "h-10 max-w-64")}
                                />
                            </Field>

                            {/* Leasable toggle */}
                            <Controller
                                control={control}
                                name="leasable"
                                render={({ field }) => (
                                    <Switch
                                        checked={!!field.value}
                                        onChange={field.onChange}
                                        label="Leasable"
                                        description="Enabling this shows the units in the Leasing module"
                                    />
                                )}
                            />

                            {/* Photos */}
                            <Field label="Unit Photos">
                                <Controller
                                    control={control}
                                    name="photos"
                                    render={({ field }) => (
                                        <FileDrop
                                            icon={Camera}
                                            title="Upload unit photos"
                                            hint="Supported: JPG, PNG, WebP (Max 10MB each)"
                                            accept="image/jpeg,image/png,image/webp"
                                            value={field.value ?? []}
                                            onChange={field.onChange}
                                        />
                                    )}
                                />
                            </Field>

                            {/* Floor plans */}
                            <Field label="Unit Floor Plans">
                                <Controller
                                    control={control}
                                    name="floorPlans"
                                    render={({ field }) => (
                                        <FileDrop
                                            icon={MapPin}
                                            title="Upload unit floor plans"
                                            hint="Supported: PDF, JPG, PNG, WebP, DWG (Max 50MB each)"
                                            accept=".pdf,.jpg,.jpeg,.png,.webp,.dwg"
                                            value={field.value ?? []}
                                            onChange={field.onChange}
                                        />
                                    )}
                                />
                            </Field>
                        </>
                    )}
                </div>

                {/* ---------- Footer buttons ---------- */}
                <div className="flex items-center justify-end gap-2 border-t border-border bg-bg/60 px-6 py-4">
                    {/* API error */}
                    {errors.root && (
                        <p role="alert" className="me-auto min-w-0 text-small text-danger">
                            {errors.root.message}
                        </p>
                    )}

                    {step === 0 ? (
                        <>
                            {/* "key" makes React create new buttons per step, so "Next" can't turn into "Create" mid-click */}
                            <button key="cancel" type="button" onClick={onCancel} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                                Cancel
                            </button>
                            <button key="next" type="button" onClick={goNext} className="inline-flex h-10 items-center gap-1.5 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700">
                                Next
                                <ChevronRight className="size-4 rtl:rotate-180" />
                            </button>
                        </>
                    ) : (
                        <>
                            <button key="back" type="button" onClick={() => setStep(0)} className="inline-flex h-10 items-center gap-1.5 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                                <ChevronLeft className="size-4 rtl:rotate-180" />
                                Back
                            </button>
                            <button
                                key="create"
                                type="submit"
                                disabled={isSubmitting}
                                className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60"
                            >
                                {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                                Create {previewIds.length > 0 && `${previewIds.length} Units`}
                            </button>
                        </>
                    )}
                </div>
            </div>
        </form>
    );
}