"use client";
/**
 * File: features/locations/components/location-picker.tsx
 * Purpose: Cascading building → level → unit picker for forms of other features (core, shared).
 *          Controlled: the form passes the 3 ids and gets all 3 back on every change
 *          (changing the building clears level and unit; changing the level clears the unit).
 *          Options:
 *            requireLevel / requireUnit → red * on the label (the form's zod schema enforces it)
 *            allowAreas                 → also list common areas (plant room, lobby…)
 *          Used by the asset and work-order forms. The Users form still has its own picker (to-do: switch it here).
 *          Accepts minimal list shapes (PickerLists): the full Building / Level / Unit types fit, and so do
 *          the lighter lists of GET /work-orders/form-options.
 */
import Field, { inputClass } from "@/components/ui/form/field";
import { cn } from "@/lib/utils";
import type { Building, Level, Unit } from "../types";

// The three ids ("" = not chosen)
export type LocationValue = { buildingId: string; levelId: string; unitId: string };

// Only the fields the picker reads
export type PickerLists = {
    buildings: Pick<Building, "id" | "name">[];
    levels: Pick<Level, "id" | "buildingId" | "name" | "order">[];
    units: (Pick<Unit, "id" | "levelId" | "category" | "name"> & { code?: string; rawType?: string })[];
};

type LocationPickerProps = PickerLists & {
    value: LocationValue;
    onChange: (next: LocationValue) => void;
    errors?: Partial<Record<keyof LocationValue, string>>;
    requireLevel?: boolean;
    requireUnit?: boolean;
    allowAreas?: boolean;
};

export default function LocationPicker({ buildings, levels, units, value, onChange, errors = {}, requireLevel, requireUnit, allowAreas }: LocationPickerProps) {
    // Cascading lists: levels of the building (top floor first), units of the level
    const buildingLevels = levels.filter((l) => l.buildingId === value.buildingId).sort((a, b) => b.order - a.order);
    const levelUnits = units.filter((u) => u.levelId === value.levelId && (allowAreas || u.category === "unit"));

    return (
        <div className="grid gap-4 sm:grid-cols-3">
            {/* Building — changing it clears level and unit */}
            <Field label="Building" htmlFor="buildingId" required error={errors.buildingId}>
                <select
                    id="buildingId"
                    value={value.buildingId}
                    onChange={(e) => onChange({ buildingId: e.target.value, levelId: "", unitId: "" })}
                    aria-invalid={!!errors.buildingId}
                    className={cn(inputClass, "h-10")}
                >
                    <option value="">Select building</option>
                    {buildings.map((b) => (
                        <option key={b.id} value={b.id}>
                            {b.name}
                        </option>
                    ))}
                </select>
            </Field>

            {/* Level — changing it clears the unit (empty list until a building is chosen) */}
            <Field label="Level" htmlFor="levelId" required={requireLevel} error={errors.levelId}>
                <select
                    id="levelId"
                    value={value.levelId}
                    onChange={(e) => onChange({ ...value, levelId: e.target.value, unitId: "" })}
                    aria-invalid={!!errors.levelId}
                    className={cn(inputClass, "h-10")}
                >
                    <option value="">{requireLevel ? "Select level" : "Whole building"}</option>
                    {buildingLevels.map((l) => (
                        <option key={l.id} value={l.id}>
                            {l.name}
                        </option>
                    ))}
                </select>
            </Field>

            {/* Unit — common areas are marked when they are allowed */}
            <Field label="Unit / Area" htmlFor="unitId" required={requireUnit} error={errors.unitId}>
                <select
                    id="unitId"
                    value={value.unitId}
                    onChange={(e) => onChange({ ...value, unitId: e.target.value })}
                    aria-invalid={!!errors.unitId}
                    className={cn(inputClass, "h-10")}
                >
                    <option value="">{requireUnit ? "Select unit" : "Whole level"}</option>
                    {levelUnits.map((u) => (
                        <option key={u.id} value={u.id}>
                            {u.code ?? u.name}
                            {u.category === "area" ? ` (${(u.rawType ?? "common area").replace("-", " ")})` : ""}
                        </option>
                    ))}
                </select>
            </Field>
        </div>
    );
}
