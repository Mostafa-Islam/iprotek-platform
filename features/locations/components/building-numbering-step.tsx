"use client";
/**
 * File: features/locations/components/building-numbering-step.tsx
 * Purpose: Step 4 of "Add Building" — unit numbering rules per category
 * (prefix, digits, reset each level, include floor code), "Unified numbering",
 * duplicate warning and a live building preview of every unit.
 */
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { AlertTriangle, Car, Home, Link2, Wrench } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { inputClass } from "@/components/ui/form/field";
import Switch from "@/components/ui/form/switch";
import { cn } from "@/lib/utils";
import {
    CATEGORY_LABEL,
    UNIT_CATEGORIES,
    findDuplicates,
    generateUnitNumbers,
    levelCode,
    type GeneratedUnit,
    type LevelDraft,
    type NumberingConfig,
    type UnitCategory,
} from "../layout";
import type { BuildingFormInput } from "../schema";
import BuildingStack, { type StackRow } from "./building-stack";
// Box color per category in the preview
const CATEGORY_BOX: Record<UnitCategory, string> = {
    parcel: "bg-primary-500 hover:bg-primary-700",
    utility: "bg-teal hover:bg-teal/80",
    parking: "bg-ink-3 hover:bg-ink-2",
};

// Adapter: form levels + generated units → rows for the generic BuildingStack (top floor first)
function toStackRows(levels: LevelDraft[], units: GeneratedUnit[]): StackRow[] {
    return [...levels]
        .sort((a, b) => b.order - a.order)
        .map((level) => ({
            key: `${level.kind}-${level.order}`,
            code: levelCode(level),
            basement: level.kind === "basement",
            cells: units
                .filter((u) => u.levelOrder === level.order)
                // key uses the index too — numbers can repeat while the user is still fixing the rules
                .map((u, i) => ({ key: `${u.number}-${i}`, title: `${u.number} · ${CATEGORY_LABEL[u.category]}`, className: CATEGORY_BOX[u.category] })),
        }));
}
// Icon + color per category card
const CATEGORY_STYLE: Record<UnitCategory, { icon: LucideIcon; color: string }> = {
    parcel: { icon: Home, color: "bg-primary-600" },
    utility: { icon: Wrench, color: "bg-teal" },
    parking: { icon: Car, color: "bg-ink-3" },
};

export default function BuildingNumberingStep() {
    const {
        control,
        register,
        formState: { errors },
    } = useFormContext<BuildingFormInput>();

    // Live values needed for the previews
    const [code, levels, numbering] = useWatch({ control, name: ["info.code", "levels", "numbering"] }) as [string, LevelDraft[], NumberingConfig];

    // Generate every unit number with the current rules (pure function from layout.ts)
    const units = generateUnitNumbers(code || "CODE", levels ?? [], numbering);
    const duplicates = findDuplicates(units);

    // First 5 numbers of one category (for the chips under each card)
    const previewOf = (category: UnitCategory) => units.filter((u) => u.category === category).slice(0, 5);

    return (
        <>
            <div>
                <h3 className="text-h3 font-semibold">Unit Numbering</h3>
                <p className="text-small text-ink-2">Configure how unit numbers are generated for each unit type</p>
            </div>

            <div className="grid gap-6 xl:grid-cols-[1fr_300px]">
                {/* ---------- Left: rule cards ---------- */}
                <div className="space-y-4">
                    {UNIT_CATEGORIES.map((category) => {
                        const { icon: Icon, color } = CATEGORY_STYLE[category];
                        const following = numbering?.unified && category !== "parcel"; // uses Parcel's rule
                        const rule = following ? numbering.rules.parcel : numbering?.rules[category];
                        const base = `numbering.rules.${category}` as const;
                        const ruleErrors = errors.numbering?.rules?.[category];

                        return (
                            <div key={category}>
                                <section className={cn("overflow-hidden rounded-card border", following ? "border-border" : "border-primary-100")}>
                                    {/* Card header */}
                                    <div className="flex items-center gap-3 border-b border-border bg-bg/60 px-4 py-3">
                                        <span className={cn("grid size-8 place-items-center rounded-control text-white", color)}>
                                            <Icon className="size-4" />
                                        </span>
                                        <p className="font-semibold">{CATEGORY_LABEL[category]}</p>
                                        {following && (
                                            <span className="ms-auto inline-flex items-center gap-1 rounded-full border border-primary-100 bg-primary-50 px-2 py-0.5 text-caption text-primary-700">
                                                <Link2 className="size-3" />
                                                Following Parcel
                                            </span>
                                        )}
                                    </div>

                                    <div className="space-y-3 p-4">
                                        {/* Editable rule (hidden when following Parcel) */}
                                        {!following && (
                                            <>
                                                <div className="grid gap-3 sm:grid-cols-2">
                                                    {/* Prefix */}
                                                    <label className="text-small text-ink-2">
                                                        Code Prefix <span className="text-ink-3">(optional)</span>
                                                        <input
                                                            {...register(`${base}.prefix`, { setValueAs: (v: string) => v.toUpperCase() })}
                                                            placeholder="P, U…"
                                                            maxLength={3}
                                                            aria-invalid={!!ruleErrors?.prefix}
                                                            className={cn(inputClass, "mt-1 h-9 uppercase")}
                                                        />
                                                        {ruleErrors?.prefix && <span className="mt-1 block text-caption text-danger-ink">{ruleErrors.prefix.message}</span>}
                                                    </label>

                                                    {/* Digits (select gives a string → convert to number) */}
                                                    <label className="text-small text-ink-2">
                                                        Digits
                                                        <select {...register(`${base}.digits`, { setValueAs: (v) => Number(v) })} className={cn(inputClass, "mt-1 h-9")}>
                                                            <option value={2}>2 digits (01, 02, 03)</option>
                                                            <option value={3}>3 digits (001, 002)</option>
                                                            <option value={4}>4 digits (0001)</option>
                                                        </select>
                                                    </label>
                                                </div>

                                                {/* Toggles */}
                                                <div className="grid gap-3 sm:grid-cols-2">
                                                    <Controller
                                                        control={control}
                                                        name={`${base}.includeLevel`}
                                                        render={({ field }) => (
                                                            <Switch checked={!!field.value} onChange={field.onChange} label="Include floor code" description="03 + 04 → 0304" />
                                                        )}
                                                    />
                                                    <Controller
                                                        control={control}
                                                        name={`${base}.resetEachLevel`}
                                                        render={({ field }) => (
                                                            <Switch checked={!!field.value} onChange={field.onChange} label="Reset on each level" description="Start again at 01 per floor" />
                                                        )}
                                                    />
                                                </div>
                                            </>
                                        )}

                                        {/* Summary when following Parcel */}
                                        {following && rule && (
                                            <p className="text-small text-ink-2">
                                                Prefix: <b>{rule.prefix || "–"}</b> • Digits: <b>{rule.digits}</b> • Floor code: <b>{rule.includeLevel ? "Yes" : "No"}</b> • Reset:{" "}
                                                <b>{rule.resetEachLevel ? "Yes" : "No"}</b>
                                            </p>
                                        )}

                                        {/* Preview chips */}
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <span className="text-caption text-ink-3">Preview:</span>
                                            {previewOf(category).length === 0 && <span className="text-caption text-ink-3">no {CATEGORY_LABEL[category].toLowerCase()} in this layout</span>}
                                            {previewOf(category).map((u, i) => (
                                                <span key={`${u.number}-${i}`} className="rounded-md bg-bg px-2 py-0.5 font-mono text-caption text-ink-2">
                                                    {u.number}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                </section>

                                {/* Unified toggle sits between Parcel and the others (like TimeTec) */}
                                {category === "parcel" && (
                                    <div className="mt-4 rounded-card border border-border px-4 py-3">
                                        <Controller
                                            control={control}
                                            name="numbering.unified"
                                            render={({ field }) => (
                                                <Switch
                                                    checked={!!field.value}
                                                    onChange={field.onChange}
                                                    label="Unified unit numbering"
                                                    description="Utilities and Parking follow Parcel's configuration"
                                                />
                                            )}
                                        />
                                    </div>
                                )}
                            </div>
                        );
                    })}

                    {/* Duplicate warning — the same check also blocks "Create" (schema.ts) */}
                    {duplicates.length > 0 && (
                        <div className="flex gap-2 rounded-control border border-danger-line bg-danger-soft px-4 py-3 text-small text-danger-ink">
                            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                            <p>
                                These rules create <b>{duplicates.length}</b> duplicate unit numbers (e.g. <span className="font-mono">{duplicates.slice(0, 3).join(", ")}</span>). Turn
                                on <b>Include floor code</b>, use different <b>prefixes</b>, or turn off <b>Reset on each level</b>.
                            </p>
                        </div>
                    )}
                </div>

                {/* ---------- Right: live building preview ---------- */}
                <div>
                    <p className="mb-1 font-semibold">Building Preview</p>
                    <p className="mb-3 text-caption text-ink-3">
                        {units.length} units on {levels?.length ?? 0} levels — hover a box to see its number
                    </p>
                    <BuildingStack
                        rows={toStackRows(levels ?? [], units)}
                        legend={UNIT_CATEGORIES.map((c) => ({ label: CATEGORY_LABEL[c], className: CATEGORY_BOX[c] }))}
                    />
                </div>
            </div>
        </>
    );
}