"use client";
/**
 * File: features/locations/components/level-setup-step.tsx
 * Purpose: Step 2 of "Add Level" — unit setup with 3 options:
 *   Empty level / Custom (enter counts) / Copy layout from another level.
 * Shows the unit numbers that will be created and the building with the new level highlighted.
 */
import { useFormContext, useWatch } from "react-hook-form";
import { Copy, LayoutGrid, SquareDashed } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import { cn } from "@/lib/utils";
import { CATEGORY_LABEL, UNIT_CATEGORIES, generateUnitNumbers, kindFromOrder, levelCode, orderFor, type LevelDraft } from "../layout";
import type { LevelFormInput } from "../schema";
import type { Building, Level, Unit } from "../types";
import BuildingStack, { type StackRow } from "./building-stack";

// The three setup options
const SETUPS: { value: "empty" | "custom" | "copy"; title: string; text: string; icon: LucideIcon }[] = [
    { value: "empty", title: "Empty Level", text: "Create the level now, add units later", icon: SquareDashed },
    { value: "custom", title: "Custom Units", text: "Enter how many units of each type", icon: LayoutGrid },
    { value: "copy", title: "Copy Layout", text: "Same units as another level", icon: Copy },
];

// Same numbering as new buildings: floor code + 2 digits, one shared sequence
const NUMBERING = {
    unified: true,
    rules: {
        parcel: { prefix: "", digits: 2 as const, resetEachLevel: true, includeLevel: true },
        utility: { prefix: "U", digits: 2 as const, resetEachLevel: true, includeLevel: true },
        parking: { prefix: "P", digits: 2 as const, resetEachLevel: true, includeLevel: true },
    },
};

// Counts of an existing level from its units ("unit" → parcel, "area" → utility)
export function countsOf(levelId: string, units: Unit[]) {
    const here = units.filter((u) => u.levelId === levelId);
    return { parcel: here.filter((u) => u.category === "unit").length, utility: here.filter((u) => u.category === "area").length, parking: 0 };
}

type LevelSetupStepProps = {
    buildings: Building[];
    levels: Level[];
    units: Unit[];
};

export default function LevelSetupStep({ buildings, levels, units }: LevelSetupStepProps) {
    const {
        register,
        control,
        formState: { errors },
    } = useFormContext<LevelFormInput>();

    const values = useWatch({ control }) as LevelFormInput;
    const building = buildings.find((b) => b.id === values.buildingId);
    const buildingLevels = levels.filter((l) => l.buildingId === values.buildingId).sort((a, b) => b.order - a.order);

    // ---------- The new level as a LevelDraft (counts depend on the chosen setup) ----------
    const counts =
        values.setup === "custom"
            ? { parcel: Number(values.parcel) || 0, utility: Number(values.utility) || 0, parking: Number(values.parking) || 0 }
            : values.setup === "copy" && values.copyFromLevelId
                ? countsOf(values.copyFromLevelId, units)
                : { parcel: 0, utility: 0, parking: 0 };

    const order = orderFor(values.kind, Number(values.number) || 0, buildingLevels.map((l) => l.order));
    const newLevel: LevelDraft = { kind: values.kind, order, name: values.name || "", ...counts };
    const newUnits = generateUnitNumbers(building?.code ?? "CODE", [newLevel], NUMBERING);

    // ---------- Adapter: existing levels (gray) + the new level (green) → BuildingStack rows ----------
    const rows: StackRow[] = [
        ...buildingLevels.map((l) => ({
            key: l.id,
            code: levelCode({ kind: kindFromOrder(l.order), order: l.order }),
            basement: l.order < 0,
            cells: units
                .filter((u) => u.levelId === l.id)
                .map((u) => ({ key: u.id, title: u.name, className: "bg-border-strong" })),
        })),
        {
            key: "new-level",
            code: levelCode(newLevel),
            side: <span className="rounded-full bg-success-soft px-2 py-0.5 text-caption font-semibold text-success-ink">New</span>,
            cells: newUnits.map((u, i) => ({ key: `${u.number}-${i}`, title: u.number, className: "bg-success" })),
        },
    ].sort((a, b) => {
        // Keep top-down order including the new row
        const orderOf = (key: string) => (key === "new-level" ? order : buildingLevels.find((l) => l.id === key)?.order ?? 0);
        return orderOf(b.key) - orderOf(a.key);
    });

    return (
        <>
            <div>
                <h3 className="text-h3 font-semibold">Unit Setup</h3>
                <p className="text-small text-ink-2">Choose how the units of {values.name || "this level"} are created</p>
            </div>

            <div className="grid gap-6 lg:grid-cols-[1fr_260px]">
                <div className="space-y-5">
                    {/* ---------- Setup options (radio cards) ---------- */}
                    <div className="grid gap-3 sm:grid-cols-3">
                        {SETUPS.map((s) => (
                            <label
                                key={s.value}
                                className={cn(
                                    "cursor-pointer rounded-card border p-4 transition-colors",
                                    values.setup === s.value ? "border-primary-500 bg-primary-50 ring-3 ring-primary-100" : "border-border hover:border-primary-500"
                                )}
                            >
                                <input type="radio" value={s.value} {...register("setup")} className="sr-only" />
                                <s.icon className={cn("mb-2 size-5", values.setup === s.value ? "text-primary-600" : "text-ink-3")} />
                                <p className="font-semibold">{s.title}</p>
                                <p className="text-caption text-ink-3">{s.text}</p>
                            </label>
                        ))}
                    </div>

                    {/* ---------- Custom: three number inputs ---------- */}
                    {values.setup === "custom" && (
                        <div>
                            <div className="grid gap-4 sm:grid-cols-3">
                                {UNIT_CATEGORIES.map((c) => (
                                    <Field key={c} label={CATEGORY_LABEL[c]} htmlFor={c}>
                                        <input id={c} type="number" min={0} {...register(c, { valueAsNumber: true })} aria-invalid={!!errors[c]} className={cn(inputClass, "h-10")} />
                                    </Field>
                                ))}
                            </div>
                            {errors.parcel && <p className="mt-2 text-caption text-danger-ink">{errors.parcel.message}</p>}
                        </div>
                    )}

                    {/* ---------- Copy: choose a level of the same building ---------- */}
                    {values.setup === "copy" && (
                        <Field label="Copy layout from" htmlFor="copyFromLevelId" required error={errors.copyFromLevelId?.message}>
                            <select id="copyFromLevelId" {...register("copyFromLevelId")} aria-invalid={!!errors.copyFromLevelId} className={cn(inputClass, "h-10")}>
                                <option value="">Select a level</option>
                                {buildingLevels.map((l) => {
                                    const c = countsOf(l.id, units);
                                    return (
                                        <option key={l.id} value={l.id}>
                                            {l.name} — {c.parcel} units{c.utility ? ` + ${c.utility} areas` : ""}
                                        </option>
                                    );
                                })}
                            </select>
                        </Field>
                    )}

                    {/* ---------- Unit numbers that will be created ---------- */}
                    <div className="rounded-control border border-border bg-bg/60 p-4">
                        <p className="mb-2 text-small font-semibold">
                            {newUnits.length === 0 ? "No units will be created" : `${newUnits.length} units will be created`}
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                            {newUnits.slice(0, 12).map((u, i) => (
                                <span key={`${u.number}-${i}`} className="rounded-md bg-surface px-2 py-0.5 font-mono text-caption text-ink-2 ring-1 ring-border">
                                    {u.number}
                                </span>
                            ))}
                            {newUnits.length > 12 && <span className="text-caption text-ink-3">+{newUnits.length - 12} more</span>}
                        </div>
                    </div>
                </div>

                {/* ---------- Building preview with the new level ---------- */}
                <div>
                    <p className="mb-3 font-semibold">{building?.name ?? "Building"}</p>
                    <BuildingStack
                        rows={rows}
                        legend={[
                            { label: "Existing", className: "bg-border-strong" },
                            { label: "New level", className: "bg-success" },
                        ]}
                    />
                </div>
            </div>
        </>
    );
}