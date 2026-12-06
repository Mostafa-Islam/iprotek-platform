"use client";
/**
 * File: features/locations/components/unit-edit-form.tsx
 * Purpose: Small "Edit Unit" form (inside a Modal): number, type and area.
 *          Building and level are read-only (moving a unit comes later).
 *          Choosing "Common Area" makes it a common area (Other Areas tab), any other type a unit.
 */
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import { cn } from "@/lib/utils";
import { updateUnit } from "../actions";
import { toUpdateUnitPayload } from "../payload";
import { UNIT_TYPES, unitEditSchema, type UnitEditInput, type UnitEditValues } from "../schema";
import type { Unit } from "../types";

type UnitEditFormProps = {
    unit: Unit;
    onCancel: () => void;
    onSaved: (values: UnitEditValues) => void;
};

// Empty input → undefined (area is optional)
const optionalNumber = (v: string) => (v === "" ? undefined : Number(v));

export default function UnitEditForm({ unit, onCancel, onSaved }: UnitEditFormProps) {
    // ---------- Form setup (filled from the unit; area 0 = not set) ----------
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<UnitEditInput, unknown, UnitEditValues>({
        resolver: zodResolver(unitEditSchema),
        mode: "onChange",
        defaultValues: { number: unit.code ?? unit.name, type: unit.type, areaSqm: unit.areaSqm || undefined },
    });

    // "Save Changes" → Server Action; API error (e.g. number already used) stays in the footer
    const onSubmit = async (values: UnitEditValues) => {
        const result = await updateUnit(unit.id, toUpdateUnitPayload(values, unit));
        if (!result.ok) {
            setError("root", { message: result.error });
            return;
        }
        onSaved(values);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)}>
            <div className="space-y-5 p-6">
                {/* ---------- Read-only: where the unit is ---------- */}
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Building" htmlFor="building">
                        <input id="building" value={unit.buildingName} readOnly className={cn(inputClass, "h-10 cursor-not-allowed bg-bg text-ink-3")} />
                    </Field>
                    <Field label="Level" htmlFor="level">
                        <input id="level" value={unit.levelName} readOnly className={cn(inputClass, "h-10 cursor-not-allowed bg-bg text-ink-3")} />
                    </Field>
                </div>

                {/* ---------- Number + type ---------- */}
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Unit Number" htmlFor="number" required error={errors.number?.message} hint="Unique in the building">
                        <input id="number" {...register("number")} aria-invalid={!!errors.number} className={cn(inputClass, "h-10 font-mono")} />
                    </Field>
                    <Field label="Unit Type" htmlFor="type" required error={errors.type?.message}>
                        <select id="type" {...register("type")} aria-invalid={!!errors.type} className={cn(inputClass, "h-10")}>
                            {UNIT_TYPES.map((t) => (
                                <option key={t} value={t}>
                                    {t}
                                </option>
                            ))}
                        </select>
                    </Field>
                </div>

                {/* ---------- Area (optional) ---------- */}
                <Field label="Area (m²)" htmlFor="areaSqm" error={errors.areaSqm?.message}>
                    <input
                        id="areaSqm"
                        type="number"
                        step="0.01"
                        {...register("areaSqm", { setValueAs: optionalNumber })}
                        aria-invalid={!!errors.areaSqm}
                        className={cn(inputClass, "h-10 max-w-48")}
                    />
                </Field>
            </div>

            {/* ---------- Footer ---------- */}
            <div className="flex items-center justify-end gap-2 border-t border-border bg-bg/60 px-6 py-4">
                {errors.root && (
                    <p role="alert" className="me-auto min-w-0 text-small text-danger">
                        {errors.root.message}
                    </p>
                )}
                <button type="button" onClick={onCancel} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                    Cancel
                </button>
                <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60"
                >
                    {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                    Save Changes
                </button>
            </div>
        </form>
    );
}
