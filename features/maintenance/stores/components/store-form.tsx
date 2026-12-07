"use client";
/**
 * File: features/maintenance/stores/components/store-form.tsx
 * Purpose: Add / Edit Store form — name, optional place (core LocationPicker: building → level →
 *          unit / common area, e.g. a store room), status and notes. Pass "store" to edit.
 */
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import LocationPicker, { type LocationValue } from "@/features/locations/components/location-picker";
import { cn } from "@/lib/utils";
import { createStore, updateStore } from "../actions";
import { storeFormSchema, toStoreFormValues, toStorePayload, type StoreFormValues } from "../schema";
import type { Store, StoreFormOptions } from "../types";

type StoreFormProps = { options: StoreFormOptions; store?: Store; onCancel: () => void; onSaved: (name: string) => void };

export default function StoreForm({ options, store, onCancel, onSaved }: StoreFormProps) {
    const {
        register,
        control,
        handleSubmit,
        setValue,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<StoreFormValues>({ resolver: zodResolver(storeFormSchema), mode: "onTouched", defaultValues: toStoreFormValues(store) });

    const [buildingId, levelId, unitId] = useWatch({ control, name: ["buildingId", "levelId", "unitId"] });
    const setPlace = (next: LocationValue) => {
        setValue("buildingId", next.buildingId, { shouldDirty: true });
        setValue("levelId", next.levelId, { shouldDirty: true });
        setValue("unitId", next.unitId, { shouldDirty: true });
    };

    // Save; API errors (e.g. name already used) go to the footer
    const onSubmit = async (values: StoreFormValues) => {
        const payload = toStorePayload(values);
        const result = store ? await updateStore(store.id, payload) : await createStore(payload);
        if (!result.ok) return setError("root", { message: result.error });
        onSaved(values.name);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col">
            <div className="space-y-5 p-6">
                <div className="grid gap-4 sm:grid-cols-3">
                    <Field label="Store Name" htmlFor="name" required error={errors.name?.message} className="sm:col-span-2">
                        <input id="name" {...register("name")} aria-invalid={!!errors.name} placeholder="e.g. Main Store" className={cn(inputClass, "h-10")} />
                    </Field>
                    <Field label="Status" htmlFor="status" hint="Inactive = no receipts, issues or transfers in">
                        <select id="status" {...register("status")} className={cn(inputClass, "h-10")}>
                            <option value="ACTIVE">Active</option>
                            <option value="INACTIVE">Inactive</option>
                        </select>
                    </Field>
                </div>

                {/* Optional place: leave the building empty for a van or an off-site store */}
                <div className="space-y-1">
                    <LocationPicker buildings={options.buildings} levels={options.levels} units={options.units} value={{ buildingId, levelId, unitId }} onChange={setPlace} allowAreas />
                    <p className="text-caption text-ink-3">Optional — leave the building empty for a van or an off-site store.</p>
                </div>

                <Field label="Notes" htmlFor="notes" error={errors.notes?.message}>
                    <textarea id="notes" rows={2} {...register("notes")} aria-invalid={!!errors.notes} placeholder="Opening hours, who holds the key…" className={cn(inputClass, "py-2")} />
                </Field>
            </div>

            {/* ---------- Footer ---------- */}
            <div className="flex items-center justify-end gap-2 border-t border-border bg-bg/60 px-6 py-4">
                {errors.root && <p role="alert" className="me-auto text-small font-medium text-danger">{errors.root.message}</p>}
                <button type="button" onClick={onCancel} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                    Cancel
                </button>
                <button type="submit" disabled={isSubmitting} className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60">
                    {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                    {store ? "Save Changes" : "Create Store"}
                </button>
            </div>
        </form>
    );
}
