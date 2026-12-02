"use client";
/**
 * File: features/locations/components/building-layout-step.tsx
 * Purpose: Step 3 of "Add Building" — layout configuration.
 *   • Quick generator: "basements + ground + N floors × M units + roof" → fills the table
 *   • Editable levels table (top floor first): rename, change counts, copy or delete a level
 *   • Add a floor on top / add a basement (exception cases), live totals
 * Uses useFieldArray to edit the "levels" list inside the form.
 */
import { useState } from "react";
import { useFieldArray, useFormContext, useWatch } from "react-hook-form";
import { ArrowDownToLine, ArrowUpToLine, Copy, Trash2, Wand2 } from "lucide-react";
import { inputClass } from "@/components/ui/form/field";
import { cn } from "@/lib/utils";
import {
    CATEGORY_LABEL,
    UNIT_CATEGORIES,
    countUnits,
    generateLevels,
    levelCode,
    levelName,
    renumberLevels,
    type GeneratorInput,
    type LevelDraft,
} from "../layout";
import type { BuildingFormInput } from "../schema";

// Colors for the small level-code chips
const KIND_CHIP: Record<LevelDraft["kind"], string> = {
    basement: "bg-ink/10 text-ink-2",
    ground: "bg-success-soft text-success-ink",
    floor: "bg-primary-50 text-primary-700",
    roof: "bg-warning-soft text-warning-ink",
};

// Small number input used in the generator and the table
const numberInput = cn(inputClass, "h-9 w-20 text-center tabular-nums");

export default function BuildingLayoutStep() {
    const {
        control,
        register,
        getValues,
        formState: { errors },
    } = useFormContext<BuildingFormInput>();

    // useFieldArray gives us the rows (fields) and helpers to change the list
    const { fields, replace } = useFieldArray({ control, name: "levels" });

    // Live values for totals (watching the whole levels array)
    const levels = (useWatch({ control, name: "levels" }) ?? []) as LevelDraft[];
    const totals = countUnits(levels.map((l) => ({ ...l, parcel: l.parcel || 0, utility: l.utility || 0, parking: l.parking || 0 })));

    // Generator inputs are NOT form data — just local UI state
    const [gen, setGen] = useState<GeneratorInput>({
        basements: 0,
        hasGround: true,
        floors: 5,
        hasRoof: false,
        parcelsPerFloor: 4,
        utilitiesPerFloor: 0,
        parkingPerBasement: 20,
    });
    const setNum = (key: keyof GeneratorInput) => (e: React.ChangeEvent<HTMLInputElement>) =>
        setGen({ ...gen, [key]: Math.max(0, Number(e.target.value) || 0) });

    // ---------- Actions ----------
    // Current list (always read fresh from the form)
    const current = () => getValues("levels") as LevelDraft[];

    // Replace the whole table with generated levels
    const generate = () => replace(generateLevels(gen));

    // Copy a level → inserted right above it (renumbered)
    const copyLevel = (index: number) => {
        const list = current();
        const copy = { ...list[index], kind: list[index].kind === "roof" ? "floor" : list[index].kind } as LevelDraft;
        copy.name = levelName(copy.kind, copy.order); // default name so it gets renumbered
        replace(renumberLevels([...list.slice(0, index + 1), copy, ...list.slice(index + 1)]));
    };

    // Delete a level (renumbered)
    const removeLevel = (index: number) => replace(renumberLevels(current().filter((_, i) => i !== index)));

    // Add a floor on top — copies the counts of the highest normal floor (or ground)
    const addFloorOnTop = () => {
        const list = current();
        const template = [...list].reverse().find((l) => l.kind === "floor" || l.kind === "ground");
        const floor: LevelDraft = {
            kind: "floor",
            order: 999, // temporary — renumberLevels fixes it
            name: levelName("floor", 999),
            parcel: template?.parcel ?? gen.parcelsPerFloor,
            utility: template?.utility ?? gen.utilitiesPerFloor,
            parking: 0,
        };
        replace(renumberLevels([...list, floor]));
    };

    // Add a basement at the bottom — parking only
    const addBasement = () => {
        const basement: LevelDraft = { kind: "basement", order: -999, name: levelName("basement", -999), parcel: 0, utility: 0, parking: gen.parkingPerBasement };
        replace(renumberLevels([basement, ...current()]));
    };

    // Error for the whole list (e.g. "The building has no units")
    const listError = errors.levels?.root?.message ?? errors.levels?.message;

    return (
        <>
            <div>
                <h3 className="text-h3 font-semibold">Layout Configuration</h3>
                <p className="text-small text-ink-2">Generate the floors in one click, then adjust any level that is different</p>
            </div>

            {/* ---------- Quick generator ---------- */}
            <div className="rounded-card border border-primary-100 bg-primary-50/50 p-4">
                <p className="mb-3 flex items-center gap-2 font-semibold text-primary-700">
                    <Wand2 className="size-4" />
                    Quick Generator
                </p>

                <div className="flex flex-wrap items-end gap-4">
                    <label className="text-small text-ink-2">
                        Basements
                        <input type="number" min={0} max={10} value={gen.basements} onChange={setNum("basements")} className={cn(numberInput, "mt-1 block")} />
                    </label>
                    <label className="text-small text-ink-2">
                        Floors
                        <input type="number" min={0} max={150} value={gen.floors} onChange={setNum("floors")} className={cn(numberInput, "mt-1 block")} />
                    </label>
                    <label className="text-small text-ink-2">
                        Parcels / floor
                        <input type="number" min={0} value={gen.parcelsPerFloor} onChange={setNum("parcelsPerFloor")} className={cn(numberInput, "mt-1 block")} />
                    </label>
                    <label className="text-small text-ink-2">
                        Utilities / floor
                        <input type="number" min={0} value={gen.utilitiesPerFloor} onChange={setNum("utilitiesPerFloor")} className={cn(numberInput, "mt-1 block")} />
                    </label>
                    <label className="text-small text-ink-2">
                        Parking / basement
                        <input type="number" min={0} value={gen.parkingPerBasement} onChange={setNum("parkingPerBasement")} className={cn(numberInput, "mt-1 block")} />
                    </label>

                    {/* Ground / roof checkboxes */}
                    <div className="flex flex-col gap-1.5 pb-1 text-small">
                        <label className="flex items-center gap-2">
                            <input type="checkbox" className="size-4 accent-primary-600" checked={gen.hasGround} onChange={(e) => setGen({ ...gen, hasGround: e.target.checked })} />
                            Ground floor
                        </label>
                        <label className="flex items-center gap-2">
                            <input type="checkbox" className="size-4 accent-primary-600" checked={gen.hasRoof} onChange={(e) => setGen({ ...gen, hasRoof: e.target.checked })} />
                            Roof
                        </label>
                    </div>

                    <button type="button" onClick={generate} className="ms-auto inline-flex h-9 items-center gap-2 rounded-control bg-primary-600 px-4 font-medium text-white hover:bg-primary-700">
                        <Wand2 className="size-4" />
                        Generate
                    </button>
                </div>
            </div>

            {/* ---------- Totals ---------- */}
            <div className="flex flex-wrap items-center gap-2 text-small">
                <span className="font-semibold">{fields.length} levels</span>
                <span className="text-ink-3">•</span>
                {UNIT_CATEGORIES.map((c) => (
                    <span key={c} className="rounded-full bg-bg px-2.5 py-0.5 text-ink-2">
                        {CATEGORY_LABEL[c]}: <b className="text-ink">{totals[c]}</b>
                    </span>
                ))}
                <span className="ms-auto font-semibold text-primary-700">Total: {totals.parcel + totals.utility + totals.parking} units</span>
            </div>

            {/* ---------- Levels table (top floor first) ---------- */}
            <div className="overflow-hidden rounded-card border border-border">
                <table className="w-full text-small">
                    <thead className="bg-bg/70 text-overline font-semibold uppercase tracking-wider text-ink-3">
                        <tr>
                            <th className="px-3 py-2 text-start">Level</th>
                            <th className="px-3 py-2 text-start">Name</th>
                            {UNIT_CATEGORIES.map((c) => (
                                <th key={c} className="px-3 py-2 text-center">
                                    {CATEGORY_LABEL[c]}
                                </th>
                            ))}
                            <th className="px-3 py-2 text-center">Total</th>
                            <th className="px-3 py-2" />
                        </tr>
                    </thead>
                    <tbody>
                        {/* Show the array reversed (roof at the top) but keep the real index for register() */}
                        {fields
                            .map((field, index) => ({ field, index }))
                            .reverse()
                            .map(({ field, index }) => {
                                const level = levels[index] ?? field;
                                const rowErrors = errors.levels?.[index];
                                const rowTotal = (level.parcel || 0) + (level.utility || 0) + (level.parking || 0);

                                return (
                                    // field.id is a stable key created by useFieldArray (never use index as key here)
                                    <tr key={field.id} className="border-t border-border">
                                        {/* Level code chip: B1 / G / 03 / R */}
                                        <td className="px-3 py-2">
                                            <span className={cn("inline-block min-w-9 rounded-md px-2 py-1 text-center font-mono font-semibold", KIND_CHIP[level.kind])}>
                                                {levelCode(level)}
                                            </span>
                                        </td>

                                        {/* Editable name */}
                                        <td className="px-3 py-2">
                                            <input {...register(`levels.${index}.name`)} aria-invalid={!!rowErrors?.name} className={cn(inputClass, "h-9 min-w-36")} />
                                        </td>

                                        {/* Parcel / Utility / Parking counts */}
                                        {UNIT_CATEGORIES.map((c) => (
                                            <td key={c} className="px-3 py-2 text-center">
                                                <input
                                                    type="number"
                                                    min={0}
                                                    {...register(`levels.${index}.${c}`, { valueAsNumber: true })}
                                                    aria-invalid={!!rowErrors?.[c]}
                                                    title={rowErrors?.[c]?.message}
                                                    className={cn(numberInput, "mx-auto")}
                                                />
                                            </td>
                                        ))}

                                        <td className="px-3 py-2 text-center font-semibold tabular-nums">{rowTotal}</td>

                                        {/* Row actions */}
                                        <td className="px-3 py-2">
                                            <div className="flex justify-end gap-1">
                                                <button type="button" onClick={() => copyLevel(index)} title="Copy this level above" className="grid size-8 place-items-center rounded-control text-ink-2 hover:bg-primary-50">
                                                    <Copy className="size-4" />
                                                </button>
                                                <button type="button" onClick={() => removeLevel(index)} title="Delete level" className="grid size-8 place-items-center rounded-control text-ink-2 hover:bg-danger-soft hover:text-danger">
                                                    <Trash2 className="size-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                    </tbody>
                </table>

                {/* Empty table */}
                {fields.length === 0 && <p className="px-4 py-10 text-center text-ink-3">No levels yet — use the generator or the buttons below.</p>}
            </div>

            {/* List-level error */}
            {listError && <p className="text-caption text-danger-ink">{listError}</p>}

            {/* ---------- Exception buttons ---------- */}
            <div className="flex flex-wrap gap-2">
                <button type="button" onClick={addFloorOnTop} className="inline-flex h-9 items-center gap-2 rounded-control border border-border bg-surface px-4 font-medium text-ink-2 hover:bg-primary-50">
                    <ArrowUpToLine className="size-4" />
                    Add floor on top
                </button>
                <button type="button" onClick={addBasement} className="inline-flex h-9 items-center gap-2 rounded-control border border-border bg-surface px-4 font-medium text-ink-2 hover:bg-primary-50">
                    <ArrowDownToLine className="size-4" />
                    Add basement
                </button>
            </div>
        </>
    );
}