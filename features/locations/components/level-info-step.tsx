"use client";
/**
 * File: features/locations/components/level-info-step.tsx
 * Purpose: Step 1 of "Add Level" — building, level type (floor / basement / ground / roof),
 * number, name (auto-filled until the user types their own), description and tags.
 */
import { useEffect } from "react";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import Field, { inputClass } from "@/components/ui/form/field";
import TagInput from "@/components/ui/form/tag-input";
import { cn } from "@/lib/utils";
import { levelName, nextFloorNumber, orderFor, type LevelKind } from "../layout";
import type { LevelFormInput } from "../schema";
import type { Building, Level } from "../types";

// Level type choices (shown as a segmented control)
const KINDS: { value: LevelKind; label: string }[] = [
    { value: "floor", label: "Floor" },
    { value: "basement", label: "Basement" },
    { value: "ground", label: "Ground" },
    { value: "roof", label: "Roof" },
];

type LevelInfoStepProps = {
    buildings: Building[];
    levels: Level[]; // all levels (filtered by the chosen building here)
};

export default function LevelInfoStep({ buildings, levels }: LevelInfoStepProps) {
    const {
        register,
        control,
        setValue,
        getFieldState,
        formState: { errors },
    } = useFormContext<LevelFormInput>();

    const [buildingId, kind, number, description] = useWatch({ control, name: ["buildingId", "kind", "number", "description"] });

    // Orders of the chosen building's levels (used for the default number and name)
    const orders = levels.filter((l) => l.buildingId === buildingId).map((l) => l.order);

    // Auto name: "Level 13", "Basement 2", "Roof"… — stops once the user edits the name
    useEffect(() => {
        if (getFieldState("name").isDirty) return;
        const order = orderFor(kind, Number(number) || 0, orders);
        setValue("name", levelName(kind, order));
        // eslint-disable-next-line react-hooks/exhaustive-deps -- "orders" is derived from buildingId
    }, [kind, number, buildingId, getFieldState, setValue]);

    // Number is only needed for floors and basements
    const needsNumber = kind === "floor" || kind === "basement";

    return (
        <>
            <div>
                <h3 className="text-h3 font-semibold">Level Information</h3>
                <p className="text-small text-ink-2">Choose the building and identify the new level</p>
            </div>

            {/* Building — choosing one suggests the next free floor number */}
            <Field label="Building" htmlFor="buildingId" required error={errors.buildingId?.message}>
                <select
                    id="buildingId"
                    {...register("buildingId", {
                        onChange: (e) => {
                            const buildingOrders = levels.filter((l) => l.buildingId === e.target.value).map((l) => l.order);
                            setValue("kind", "floor");
                            setValue("number", nextFloorNumber(buildingOrders), { shouldValidate: true });
                        },
                    })}
                    aria-invalid={!!errors.buildingId}
                    className={cn(inputClass, "h-10")}
                >
                    <option value="">Select building</option>
                    {buildings.map((b) => (
                        <option key={b.id} value={b.id}>
                            {b.name} ({b.code}) — {b.levels} levels
                        </option>
                    ))}
                </select>
            </Field>

            {/* Level type — radio buttons styled as a segmented control */}
            <Field label="Level Type" required>
                <div className="grid grid-cols-4 gap-1 rounded-control border border-border bg-bg p-1">
                    {KINDS.map((k) => (
                        <label
                            key={k.value}
                            className={cn(
                                "cursor-pointer rounded-[8px] py-1.5 text-center text-small font-medium",
                                kind === k.value ? "bg-surface text-primary-700 shadow-sm" : "text-ink-2 hover:text-ink"
                            )}
                        >
                            <input type="radio" value={k.value} {...register("kind")} className="sr-only" />
                            {k.label}
                        </label>
                    ))}
                </div>
            </Field>

            <div className="grid gap-4 sm:grid-cols-[160px_1fr]">
                {/* Number (floor 7 / basement 2) — hidden for ground and roof */}
                {needsNumber ? (
                    <Field label={kind === "basement" ? "Basement No." : "Floor No."} htmlFor="number" required error={errors.number?.message}>
                        <input id="number" type="number" min={1} {...register("number", { valueAsNumber: true })} aria-invalid={!!errors.number} className={cn(inputClass, "h-10")} />
                    </Field>
                ) : (
                    // Ground / roof can still be duplicates → show that error here
                    <Field label="Position" error={errors.number?.message}>
                        <p className="flex h-10 items-center text-small text-ink-2">{kind === "ground" ? "Ground level (0)" : "Above the top floor"}</p>
                    </Field>
                )}

                {/* Name (auto-filled) */}
                <Field label="Name" htmlFor="name" required error={errors.name?.message} hint="Filled automatically — you can change it">
                    <input id="name" {...register("name")} aria-invalid={!!errors.name} className={cn(inputClass, "h-10")} />
                </Field>
            </div>

            {/* Description */}
            <Field label="Description" htmlFor="description" hint={`${description?.length ?? 0}/250`} error={errors.description?.message}>
                <textarea id="description" rows={3} {...register("description")} aria-invalid={!!errors.description} className={cn(inputClass, "py-2")} />
            </Field>

            {/* Tags */}
            <Field label="Tags" htmlFor="tags" hint="Add tags to categorize this level">
                <Controller control={control} name="tags" render={({ field }) => <TagInput id="tags" value={field.value ?? []} onChange={field.onChange} />} />
            </Field>
        </>
    );
}