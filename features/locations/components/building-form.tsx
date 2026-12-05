"use client";
/**
 * File: features/locations/components/building-form.tsx
 * Purpose: "Add Building" form shell — 4 steps (Information, Location, Layout, Numbering),
 * left steps menu, Next/Previous/Create buttons and validation per step.
 * Each step's fields live in their own file and read the form through useFormContext().
 */
import { useState } from "react";
import { FormProvider, useForm, type DefaultValues } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Building2, Check, ChevronLeft, ChevronRight, Hash, Layers, Loader2, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import { generateLevels } from "../layout";
import { BUILDING_STEPS, buildingFormSchema, type BuildingFormInput, type BuildingFormValues } from "../schema";
import BuildingInfoStep from "./building-info-step";
import BuildingLocationStep from "./building-location-step";
import BuildingLayoutStep from "./building-layout-step";
import BuildingNumberingStep from "./building-numbering-step";
import { createBuilding } from "../actions";
import { toCreateBuildingPayload } from "../payload";
// Steps shown in the left menu (same order as BUILDING_STEPS in schema.ts)
const STEPS = [
    { label: "Building Information", icon: Building2 },
    { label: "Location", icon: MapPin },
    { label: "Layout Configuration", icon: Layers },
    { label: "Unit Numbering", icon: Hash },
];

// Same numbering rule for all categories to start with: 2 digits, reset each level, include floor code
const DEFAULT_RULE = { prefix: "", digits: 2 as const, resetEachLevel: true, includeLevel: true };

// Starting values for a new building ("DefaultValues" allows leaving fields empty, e.g. type and zone)
const DEFAULT_VALUES: DefaultValues<BuildingFormInput> = {
    info: { name: "", nameAr: "", code: "", description: "", tags: [], images: [], attachments: [] },
    location: { address: "" },
    // Starts with ground floor + 5 floors × 4 parcels (changed in the Layout step)
    levels: generateLevels({ basements: 0, hasGround: true, floors: 5, hasRoof: false, parcelsPerFloor: 4, utilitiesPerFloor: 0, parkingPerBasement: 0 }),
    // Utilities and Parking get their own prefix (U / P) so they never clash with parcels when Unified is off
    numbering: {
        unified: true,
        rules: { parcel: DEFAULT_RULE, utility: { ...DEFAULT_RULE, prefix: "U" }, parking: { ...DEFAULT_RULE, prefix: "P" } },
    },
};

type BuildingFormProps = {
    onCancel: () => void;
    onCreated: (values: BuildingFormValues) => void;
};

export default function BuildingForm({ onCancel, onCreated }: BuildingFormProps) {
    const [step, setStep] = useState(0);
    const [done, setDone] = useState<number[]>([]); // steps that passed validation (✓ in the menu)

    // ---------- Form setup ----------
    const form = useForm<BuildingFormInput, unknown, BuildingFormValues>({
        resolver: zodResolver(buildingFormSchema),
        mode: "onChange",
        defaultValues: DEFAULT_VALUES,
    });

    const isLast = step === STEPS.length - 1;

    // Validate only the current step's group (e.g. "info"), then move forward
    const goNext = async () => {
        const ok = await form.trigger(BUILDING_STEPS[step]);
        if (!ok) return;
        setDone((d) => [...new Set([...d, step])]);
        setStep((s) => s + 1);
    };

    // Clicking a step in the menu: back is free, forward only one step at a time with validation
    const goTo = (target: number) => {
        if (target < step) setStep(target);
        else if (target === step + 1) goNext();
    };

    // "Create" — all steps are valid here; save through the Server Action
    const onSubmit = async (values: BuildingFormValues) => {
        const result = await createBuilding(toCreateBuildingPayload(values));

        // API error (e.g. code already used) → show it above the buttons
        if (!result.ok) {
            form.setError("root", { message: result.error });
            return;
        }

        onCreated(values);
    };

    return (
        // FormProvider shares "form" with every step component (they call useFormContext())
        <FormProvider {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="flex h-[min(720px,calc(90vh-80px))]">
                {/* ---------- Left: steps menu ---------- */}
                <nav className="hidden w-60 shrink-0 border-e border-border bg-bg/60 p-3 sm:block">
                    {STEPS.map((s, i) => (
                        <button
                            key={s.label}
                            type="button"
                            onClick={() => goTo(i)}
                            className={cn(
                                "mb-1 flex w-full items-center gap-3 rounded-control px-3 py-2.5 text-start font-medium",
                                step === i ? "bg-primary-100 text-primary-700" : "text-ink-2 hover:bg-primary-50"
                            )}
                        >
                            {/* Green check for finished steps, otherwise the step icon */}
                            {done.includes(i) && step !== i ? <Check className="size-4 text-success" /> : <s.icon className="size-4" />}
                            {s.label}
                        </button>
                    ))}
                </nav>

                {/* ---------- Right: current step + footer ---------- */}
                <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex-1 space-y-5 overflow-y-auto p-6">
                        {step === 0 && <BuildingInfoStep />}
                        {step === 1 && <BuildingLocationStep />}
                        {step === 2 && <BuildingLayoutStep />}
                        {step === 3 && <BuildingNumberingStep />}
                    </div>

                    {/* ---------- Footer ---------- */}
                    <div className="flex items-center justify-between gap-2 border-t border-border bg-bg/60 px-6 py-4">
                        <button type="button" onClick={onCancel} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                            Cancel
                        </button>

                        <div className="flex gap-2">
                            {/* Previous (hidden on the first step) */}
                            {step > 0 && (
                                <button key="prev" type="button" onClick={() => setStep(step - 1)} className="inline-flex h-10 items-center gap-1.5 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                                    <ChevronLeft className="size-4 rtl:rotate-180" />
                                    Previous
                                </button>
                            )}

                            {/* Next, or Create on the last step ("key" stops React reusing the same button) */}
                            {isLast ? (
                                <button
                                    key="create"
                                    type="submit"
                                    disabled={form.formState.isSubmitting}
                                    className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60"
                                >
                                    {form.formState.isSubmitting && <Loader2 className="size-4 animate-spin" />}
                                    Create Building
                                </button>
                            ) : (
                                <button key="next" type="button" onClick={goNext} className="inline-flex h-10 items-center gap-1.5 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700">
                                    Next
                                    <ChevronRight className="size-4 rtl:rotate-180" />
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </form>
        </FormProvider>
    );
}