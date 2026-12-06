"use client";
/**
 * File: features/locations/components/level-form.tsx
 * Purpose: "Add Level" form shell — 2 steps (Level Information, Unit Setup),
 * left steps menu, Next/Previous/Create, validation with a schema built from
 * the existing levels (so duplicates are caught). Saves through the createLevel Server Action;
 * API errors (e.g. unit numbers already used) are shown in the footer.
 */
import { useMemo, useState } from "react";
import { FormProvider, useForm, type DefaultValues } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, ChevronLeft, ChevronRight, Layers, Loader2, Settings2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { createLevel } from "../actions";
import { kindOfLevel } from "../layout";
import { toCreateLevelPayload } from "../payload";
import { LEVEL_STEP1_FIELDS, makeLevelFormSchema, type LevelFormInput, type LevelFormValues } from "../schema";
import type { Building, Level, Unit } from "../types";
import LevelInfoStep from "./level-info-step";
import LevelSetupStep from "./level-setup-step";

const STEPS = [
    { label: "Level Information", icon: Layers },
    { label: "Unit Setup", icon: Settings2 },
];

const DEFAULT_VALUES: DefaultValues<LevelFormInput> = {
    buildingId: "",
    kind: "floor",
    number: 1,
    name: "",
    description: "",
    tags: [],
    setup: "copy", // the most common exception: "one more floor like the others"
    parcel: 0,
    utility: 0,
    parking: 0,
    copyFromLevelId: "",
};

type LevelFormProps = {
    buildings: Building[];
    levels: Level[];
    units: Unit[];
    onCancel: () => void;
    onCreated: (summary: { name: string; building: string; units: number }) => void;
};

export default function LevelForm({ buildings, levels, units, onCancel, onCreated }: LevelFormProps) {
    const [step, setStep] = useState(0);

    // Build the schema once from the existing levels (schema factory)
    const schema = useMemo(
        // kindOfLevel reads the code, so an existing Roof is recognised (the order alone can't tell)
        () => makeLevelFormSchema(levels.map((l) => ({ buildingId: l.buildingId, order: l.order, kind: kindOfLevel(l) }))),
        [levels]
    );

    const form = useForm<LevelFormInput, unknown, LevelFormValues>({
        resolver: zodResolver(schema),
        mode: "onChange",
        defaultValues: DEFAULT_VALUES,
    });

    // Step 1 → validate its fields (including the "already exists" check) then go on
    const goNext = async () => {
        if (await form.trigger(LEVEL_STEP1_FIELDS)) setStep(1);
    };

    // "Create Level" — build the API body (same unit numbers as the preview) and save
    const onSubmit = async (values: LevelFormValues) => {
        const building = buildings.find((b) => b.id === values.buildingId);
        if (!building) return; // can't happen: buildingId is validated

        const payload = toCreateLevelPayload(values, building, levels, units);
        const result = await createLevel(payload);

        // API error (e.g. level code or unit numbers already used) → show it in the footer
        if (!result.ok) {
            form.setError("root", { message: result.error });
            return;
        }

        onCreated({ name: values.name, building: building.name, units: payload.units.length });
    };

    return (
        <FormProvider {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="flex h-[min(640px,calc(90vh-80px))]">
                {/* ---------- Left: steps menu ---------- */}
                <nav className="hidden w-56 shrink-0 border-e border-border bg-bg/60 p-3 sm:block">
                    {STEPS.map((s, i) => (
                        <button
                            key={s.label}
                            type="button"
                            onClick={() => (i > step ? goNext() : setStep(i))}
                            className={cn(
                                "mb-1 flex w-full items-center gap-3 rounded-control px-3 py-2.5 text-start font-medium",
                                step === i ? "bg-primary-100 text-primary-700" : "text-ink-2 hover:bg-primary-50"
                            )}
                        >
                            {i < step ? <Check className="size-4 text-success" /> : <s.icon className="size-4" />}
                            {s.label}
                        </button>
                    ))}
                </nav>

                {/* ---------- Right: step content + footer ---------- */}
                <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex-1 space-y-5 overflow-y-auto p-6">
                        {step === 0 && <LevelInfoStep buildings={buildings} levels={levels} />}
                        {step === 1 && <LevelSetupStep buildings={buildings} levels={levels} units={units} />}
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-border bg-bg/60 px-6 py-4">
                        <button type="button" onClick={onCancel} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                            Cancel
                        </button>

                        {/* API error (e.g. "Unit numbers already used: …") */}
                        {form.formState.errors.root && (
                            <p role="alert" className="min-w-0 flex-1 text-end text-small text-danger">
                                {form.formState.errors.root.message}
                            </p>
                        )}

                        <div className="flex gap-2">
                            {step === 1 && (
                                <button key="prev" type="button" onClick={() => setStep(0)} className="inline-flex h-10 items-center gap-1.5 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                                    <ChevronLeft className="size-4 rtl:rotate-180" />
                                    Previous
                                </button>
                            )}
                            {step === 0 ? (
                                <button key="next" type="button" onClick={goNext} className="inline-flex h-10 items-center gap-1.5 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700">
                                    Next
                                    <ChevronRight className="size-4 rtl:rotate-180" />
                                </button>
                            ) : (
                                <button
                                    key="create"
                                    type="submit"
                                    disabled={form.formState.isSubmitting}
                                    className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60"
                                >
                                    {form.formState.isSubmitting && <Loader2 className="size-4 animate-spin" />}
                                    Create Level
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </form>
        </FormProvider>
    );
}