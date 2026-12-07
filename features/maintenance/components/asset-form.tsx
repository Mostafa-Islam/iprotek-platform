"use client";
/**
 * File: features/maintenance/components/asset-form.tsx
 * Purpose: Add / Edit Asset form (one form for both) in sections:
 *          Asset Information (code read-only, name, category, status, criticality),
 *          Location (core LocationPicker: building → level → unit or common area),
 *          Equipment Details (brand, model, serial no., supplier),
 *          Purchase & Warranty (dates, cost in QAR), Notes.
 *          Pass "asset" to edit; "preset" fixes nothing but pre-fills the place (Add from a page).
 *          The API checks the place (level in the building, unit on the level); its message shows in the footer.
 */
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Boxes, CalendarClock, Loader2, MapPin, NotebookPen, Wrench } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import FormSection from "@/components/ui/form/form-section";
import LocationPicker, { type LocationValue } from "@/features/locations/components/location-picker";
import type { LocationLists } from "@/features/locations/types";
import { cn } from "@/lib/utils";
import { createAsset, updateAsset } from "../actions";
import { emptyAssetValues, toAssetFormValues, toAssetPayload, type PresetPlace } from "../payload";
import { assetFormSchema, type AssetFormValues } from "../schema";
import { ASSET_STATUS_OPTIONS, CRITICALITY_OPTIONS } from "../tones";
import type { Asset, Category } from "../types";

// Lists the form needs: ASSET categories + the location lists (passed from the page)
export type AssetFormLists = LocationLists & { categories: Category[] };

type AssetFormProps = AssetFormLists & {
    asset?: Asset;          // given → Edit mode
    preset?: PresetPlace;   // Add from a building / unit page → place pre-filled
    onCancel: () => void;
    onSaved: (values: AssetFormValues, assetCode?: string) => void; // assetCode only after creating
};

// Read-only look for the generated asset code
const lockedClass = "h-10 cursor-not-allowed bg-bg font-mono text-ink-3";

export default function AssetForm({ categories, buildings, levels, units, asset, preset, onCancel, onSaved }: AssetFormProps) {
    const {
        register,
        control,
        handleSubmit,
        setValue,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<AssetFormValues>({
        resolver: zodResolver(assetFormSchema),
        mode: "onTouched",
        defaultValues: asset ? toAssetFormValues(asset) : emptyAssetValues(preset),
    });

    // Live place for the picker; the picker returns all 3 ids on every change
    const [buildingId, levelId, unitId] = useWatch({ control, name: ["buildingId", "levelId", "unitId"] });
    const setPlace = (next: LocationValue) => {
        setValue("buildingId", next.buildingId, { shouldValidate: true, shouldDirty: true });
        setValue("levelId", next.levelId, { shouldDirty: true });
        setValue("unitId", next.unitId, { shouldDirty: true });
    };

    // Save (create or update); API errors (e.g. "Unit not found on this level") go to the footer
    const onSubmit = async (values: AssetFormValues) => {
        const payload = toAssetPayload(values);
        if (asset) {
            const result = await updateAsset(asset.id, payload);
            if (!result.ok) return setError("root", { message: result.error });
            return onSaved(values);
        }
        const result = await createAsset(payload);
        if (!result.ok) return setError("root", { message: result.error });
        onSaved(values, result.data.assetCode);
    };

    // Small text input used in the details sections
    const textField = (name: "brand" | "model" | "serialNumber" | "supplier", label: string, placeholder: string) => (
        <Field label={label} htmlFor={name} error={errors[name]?.message}>
            <input id={name} {...register(name)} aria-invalid={!!errors[name]} placeholder={placeholder} className={cn(inputClass, "h-10")} />
        </Field>
    );

    // Date input
    const dateField = (name: "purchaseDate" | "installDate" | "warrantyExpiry", label: string) => (
        <Field label={label} htmlFor={name} error={errors[name]?.message}>
            <input id={name} type="date" {...register(name)} aria-invalid={!!errors[name]} className={cn(inputClass, "h-10")} />
        </Field>
    );

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex max-h-[calc(90vh-80px)] flex-col">
            <div className="flex-1 space-y-8 overflow-y-auto p-6">
                {/* ---------- Asset information ---------- */}
                <FormSection icon={Boxes} title="Asset Information">
                    <div className="grid gap-4 sm:grid-cols-3">
                        <Field label="Asset Code" htmlFor="assetCode" hint={asset ? undefined : "Given automatically when saved"}>
                            <input id="assetCode" value={asset?.assetCode ?? "Auto-generated"} readOnly className={cn(inputClass, lockedClass)} />
                        </Field>
                        <Field label="Asset Name" htmlFor="name" required error={errors.name?.message} className="sm:col-span-2">
                            <input id="name" {...register("name")} aria-invalid={!!errors.name} placeholder="e.g. Passenger Elevator 1" className={cn(inputClass, "h-10")} />
                        </Field>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">
                        <Field label="Category" htmlFor="categoryId" required error={errors.categoryId?.message}>
                            <select id="categoryId" {...register("categoryId")} aria-invalid={!!errors.categoryId} className={cn(inputClass, "h-10")}>
                                <option value="">Select category</option>
                                {categories.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.name}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        {/* "Under Maintenance" belongs to work orders: shown read-only, never offered by hand */}
                        {asset?.status === "UNDER_MAINTENANCE" ? (
                            <Field label="Status" htmlFor="status" hint="Set automatically by work orders">
                                <input id="status" value="Under Maintenance" readOnly className={cn(inputClass, lockedClass, "font-sans")} />
                            </Field>
                        ) : (
                            <Field label="Status" htmlFor="status" required hint="Under Maintenance is set automatically by work orders">
                                <select id="status" {...register("status")} className={cn(inputClass, "h-10")}>
                                    {ASSET_STATUS_OPTIONS.filter((o) => o.value !== "UNDER_MAINTENANCE").map((o) => (
                                        <option key={o.value} value={o.value}>
                                            {o.label}
                                        </option>
                                    ))}
                                </select>
                            </Field>
                        )}
                        <Field label="Criticality" htmlFor="criticality" required hint="How serious it is when this asset stops">
                            <select id="criticality" {...register("criticality")} className={cn(inputClass, "h-10")}>
                                {CRITICALITY_OPTIONS.map((o) => (
                                    <option key={o.value} value={o.value}>
                                        {o.label}
                                    </option>
                                ))}
                            </select>
                        </Field>
                    </div>
                </FormSection>

                {/* ---------- Location (building required; level and unit / common area optional) ---------- */}
                <FormSection icon={MapPin} title="Location">
                    <LocationPicker
                        buildings={buildings}
                        levels={levels}
                        units={units}
                        value={{ buildingId, levelId, unitId }}
                        onChange={setPlace}
                        errors={{ buildingId: errors.buildingId?.message, levelId: errors.levelId?.message, unitId: errors.unitId?.message }}
                        allowAreas
                    />
                </FormSection>

                {/* ---------- Equipment details ---------- */}
                <FormSection icon={Wrench} title="Equipment Details">
                    <div className="grid gap-4 sm:grid-cols-2">
                        {textField("brand", "Brand", "e.g. Daikin")}
                        {textField("model", "Model", "e.g. FTKF50")}
                        {textField("serialNumber", "Serial No.", "Serial number on the nameplate")}
                        {textField("supplier", "Supplier", "Who sold / installed it")}
                    </div>
                </FormSection>

                {/* ---------- Purchase & warranty ---------- */}
                <FormSection icon={CalendarClock} title="Purchase & Warranty">
                    <div className="grid gap-4 sm:grid-cols-2">
                        {dateField("purchaseDate", "Purchase Date")}
                        <Field label="Purchase Cost (QAR)" htmlFor="purchaseCost" error={errors.purchaseCost?.message}>
                            <input id="purchaseCost" inputMode="decimal" {...register("purchaseCost")} aria-invalid={!!errors.purchaseCost} placeholder="0.00" className={cn(inputClass, "h-10")} />
                        </Field>
                        {dateField("installDate", "Install Date")}
                        {dateField("warrantyExpiry", "Warranty Expiry")}
                    </div>
                </FormSection>

                {/* ---------- Notes ---------- */}
                <FormSection icon={NotebookPen} title="Notes">
                    <Field label="Notes" htmlFor="notes" error={errors.notes?.message}>
                        <textarea id="notes" rows={3} {...register("notes")} aria-invalid={!!errors.notes} placeholder="Anything the technicians should know" className={cn(inputClass, "py-2")} />
                    </Field>
                </FormSection>
            </div>

            {/* ---------- Footer ---------- */}
            <div className="flex items-center justify-end gap-2 border-t border-border bg-bg/60 px-6 py-4">
                {/* Save error from the API (e.g. "Level not found in this building") */}
                {errors.root && <p role="alert" className="me-auto text-small font-medium text-danger">{errors.root.message}</p>}

                <button type="button" onClick={onCancel} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                    Cancel
                </button>
                <button type="submit" disabled={isSubmitting} className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60">
                    {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                    {asset ? "Save Changes" : "Create Asset"}
                </button>
            </div>
        </form>
    );
}
