"use client";
/**
 * File: features/leasing/components/leasable-unit-form.tsx
 * Purpose: "Leasing data" of one unit (leasing.edit): on the market or not, asking rent (QAR / month), furnishing, parking
 *          spaces, notes. Area stays the unit's own (Locations). Saved through PUT /leasing/units/:unitId.
 */
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import Switch from "@/components/ui/form/switch";
import { cn } from "@/lib/utils";
import { saveLeasableUnit } from "../actions";
import { toLeasableUnitPayload, toLeasableUnitValues } from "../payload";
import { leasableUnitFormSchema, type LeasableUnitFormValues } from "../schema";
import { FURNISHING_OPTIONS } from "../tones";
import type { LeasableUnit } from "../types";

export default function LeasableUnitForm({ unit, onClose }: { unit: LeasableUnit; onClose: () => void }) {
    const {
        register,
        control,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<LeasableUnitFormValues>({ resolver: zodResolver(leasableUnitFormSchema), defaultValues: toLeasableUnitValues(unit) });

    const onSubmit = async (values: LeasableUnitFormValues) => {
        const result = await saveLeasableUnit(unit.id, toLeasableUnitPayload(values));
        if (!result.ok) return setError("root", { message: result.error });
        onClose();
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col">
            <div className="space-y-4 p-6">
                <Controller
                    control={control}
                    name="leasable"
                    render={({ field }) => <Switch checked={field.value} onChange={field.onChange} label="On the leasing market" description="Off = owner-occupied, reserved or not for rent (not counted as vacant)" />}
                />
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Asking rent (QAR / month)" htmlFor="askingRent" error={errors.askingRent?.message} hint="Offers below it are flagged for the approver">
                        <input id="askingRent" inputMode="decimal" {...register("askingRent")} className={cn(inputClass, "h-10")} />
                    </Field>
                    <Field label="Furnishing" htmlFor="furnishing">
                        <select id="furnishing" {...register("furnishing")} className={cn(inputClass, "h-10")}>
                            {FURNISHING_OPTIONS.map((o) => (
                                <option key={o.value} value={o.value}>
                                    {o.label}
                                </option>
                            ))}
                        </select>
                    </Field>
                </div>
                <Field label="Parking spaces" htmlFor="parkingSpaces" error={errors.parkingSpaces?.message} className="sm:w-1/2">
                    <input id="parkingSpaces" type="number" min={0} max={50} {...register("parkingSpaces", { valueAsNumber: true })} className={cn(inputClass, "h-10")} />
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
                    Save
                </button>
            </div>
        </form>
    );
}
