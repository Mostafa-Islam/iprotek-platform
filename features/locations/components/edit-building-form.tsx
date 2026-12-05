"use client";
/**
 * File: features/locations/components/edit-building-form.tsx
 * Purpose: "Edit Building" form shell — 2 steps (Information, Location) that reuse the
 *          Add Building step components in edit mode, plus an Active / Inactive switch.
 *          Code, levels and units can't be changed here.
 */
import { useState } from "react";
import { Controller, FormProvider, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Building2, Check, ChevronLeft, ChevronRight, Loader2, MapPin } from "lucide-react";
import Switch from "@/components/ui/form/switch";
import { cn } from "@/lib/utils";
import { updateBuilding } from "../actions";
import { toEditBuildingDefaults, toUpdateBuildingPayload } from "../payload";
import { BUILDING_EDIT_STEPS, buildingEditSchema, type BuildingEditInput, type BuildingEditValues } from "../schema";
import type { Building } from "../types";
import BuildingInfoStep from "./building-info-step";
import BuildingLocationStep from "./building-location-step";

// Steps shown in the left menu (same order as BUILDING_EDIT_STEPS in schema.ts)
const STEPS = [
    { label: "Building Information", icon: Building2 },
    { label: "Location", icon: MapPin },
];

type EditBuildingFormProps = {
    building: Building;
    onCancel: () => void;
    onSaved: (values: BuildingEditValues) => void;
};

export default function EditBuildingForm({ building, onCancel, onSaved }: EditBuildingFormProps) {
    const [step, setStep] = useState(0);
    const [done, setDone] = useState<number[]>([]); // steps that passed validation (✓ in the menu)

    // ---------- Form setup (filled from the building) ----------
    const form = useForm<BuildingEditInput, unknown, BuildingEditValues>({
        resolver: zodResolver(buildingEditSchema),
        mode: "onChange",
        defaultValues: toEditBuildingDefaults(building),
    });

    const isLast = step === STEPS.length - 1;

    // Validate only the current step's group, then move forward
    const goNext = async () => {
        const ok = await form.trigger(BUILDING_EDIT_STEPS[step]);
        if (!ok) return;
        setDone((d) => [...new Set([...d, step])]);
        setStep((s) => s + 1);
    };

    // Clicking a step in the menu: back is free, forward only with validation
    const goTo = (target: number) => {
        if (target < step) setStep(target);
        else if (target === step + 1) goNext();
    };

    // "Save Changes" — send only the editable fields through the Server Action
    const onSubmit = async (values: BuildingEditValues) => {
        const result = await updateBuilding(building.id, toUpdateBuildingPayload(values));

        // API error → show it above the buttons
        if (!result.ok) {
            form.setError("root", { message: result.error });
            return;
        }

        onSaved(values);
    };

    // Invalid fields on a step you are not looking at → jump to that step so the error is visible
    const onInvalid = () => {
        const errors = form.formState.errors;
        if (errors.info) setStep(0);
        else if (errors.location) setStep(1);
    };

    return (
        // FormProvider shares "form" with the step components (they call useFormContext())
        <FormProvider {...form}>
            <form onSubmit={form.handleSubmit(onSubmit, onInvalid)} className="flex h-[min(640px,calc(90vh-80px))]">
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
                        {step === 0 && (
                            <>
                                <BuildingInfoStep edit />

                                {/* Status — inactive buildings stay in the system but are marked as not in use */}
                                <Controller
                                    control={form.control}
                                    name="status"
                                    render={({ field }) => (
                                        <Switch
                                            checked={field.value === "active"}
                                            onChange={(on) => field.onChange(on ? "active" : "inactive")}
                                            label="Active"
                                            description="Turn off to mark this building as inactive"
                                        />
                                    )}
                                />
                            </>
                        )}
                        {step === 1 && <BuildingLocationStep edit />}
                    </div>

                    {/* ---------- Footer ---------- */}
                    <div className="flex items-center justify-between gap-2 border-t border-border bg-bg/60 px-6 py-4">
                        <button type="button" onClick={onCancel} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                            Cancel
                        </button>

                        {/* API error (e.g. building was deleted meanwhile) */}
                        {form.formState.errors.root && (
                            <p role="alert" className="min-w-0 flex-1 text-end text-small text-danger">
                                {form.formState.errors.root.message}
                            </p>
                        )}

                        <div className="flex gap-2">
                            {/* Previous (hidden on the first step) */}
                            {step > 0 && (
                                <button key="prev" type="button" onClick={() => setStep(step - 1)} className="inline-flex h-10 items-center gap-1.5 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                                    <ChevronLeft className="size-4 rtl:rotate-180" />
                                    Previous
                                </button>
                            )}

                            {/* Next, or Save on the last step ("key" stops React reusing the same button) */}
                            {isLast ? (
                                <button
                                    key="save"
                                    type="submit"
                                    disabled={form.formState.isSubmitting}
                                    className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60"
                                >
                                    {form.formState.isSubmitting && <Loader2 className="size-4 animate-spin" />}
                                    Save Changes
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
