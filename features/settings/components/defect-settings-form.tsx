"use client";
/**
 * File: features/settings/components/defect-settings-form.tsx
 * Purpose: Settings → Defects (DLP tracking, Step 36): fix-by days per severity (default target date when a defect is sent
 *          to the contractor), the default DLP length in months (end date = handover + N months when left empty) and
 *          "a joint inspection before Rectified". Opens read-only; "Edit" → Save / Cancel. Without "settings.edit" there
 *          is no Edit button. Defaults follow Qatar FM practice — to confirm with the customer.
 */
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarRange, CheckCircle2, Info, Loader2, Pencil, Timer } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import Switch from "@/components/ui/form/switch";
import SectionCard from "@/components/ui/section-card";
import { cn } from "@/lib/utils";
import { saveSetting } from "../actions";
import { defectSettingsSchema, type DefectSettings } from "../schema";
import type { SettingResult } from "../types";
import LastSaved from "./last-saved";

// Severity rows (same keys as the API's DefectSeverity) with a short meaning
const SEVERITIES = [
    { key: "CRITICAL", label: "Critical", hint: "Safety, water ingress, no power / water" },
    { key: "HIGH", label: "High", hint: "Affects use of the unit" },
    { key: "MEDIUM", label: "Medium", hint: "Works, but needs fixing" },
    { key: "LOW", label: "Low", hint: "Cosmetic" },
] as const;

export default function DefectSettingsForm({ initial, canEdit }: { initial: SettingResult<DefectSettings>; canEdit: boolean }) {
    const [saved, setSaved] = useState<SettingResult<DefectSettings>>(initial);
    const [editing, setEditing] = useState(false);
    const [message, setMessage] = useState<string | null>(null);

    const {
        control,
        register,
        handleSubmit,
        reset,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<DefectSettings>({ resolver: zodResolver(defectSettingsSchema), mode: "onChange", defaultValues: initial.value });

    // Cancel: back to the saved values, read-only again
    const cancel = () => {
        reset(saved.value);
        setEditing(false);
    };

    // Save the whole value, then back to read-only
    const onSubmit = async (values: DefectSettings) => {
        setMessage(null);
        const result = await saveSetting("defects", values);
        if (!result.ok) return setError("root", { message: result.error });
        setSaved(result.data);
        reset(result.data.value);
        setEditing(false);
        setMessage("Settings saved");
    };

    const readOnly = !editing;

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {/* ---------- Top bar: hint + Edit / Save ---------- */}
            <div className="flex flex-wrap items-center gap-3">
                <p className="me-auto flex items-start gap-2 text-small text-ink-2">
                    <Info className="mt-0.5 size-4 shrink-0 text-primary-600" />
                    Changes apply to defects sent and DLP periods saved from now on.
                </p>
                {message && !editing && (
                    <p role="status" className="flex items-center gap-1.5 text-small font-medium text-success-ink">
                        <CheckCircle2 className="size-4" />
                        {message}
                    </p>
                )}
                {canEdit &&
                    (editing ? (
                        <>
                            <button key="cancel" type="button" onClick={cancel} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                                Cancel
                            </button>
                            <button key="save" type="submit" disabled={isSubmitting} className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60">
                                {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                                Save Changes
                            </button>
                        </>
                    ) : (
                        <button
                            key="edit"
                            type="button"
                            onClick={() => {
                                setMessage(null);
                                setEditing(true);
                            }}
                            className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700"
                        >
                            <Pencil className="size-4" />
                            Edit
                        </button>
                    ))}
            </div>

            {/* API error */}
            {errors.root && <p role="alert" className="rounded-control border border-danger-line bg-danger-soft px-4 py-3 text-small font-medium text-danger-ink">{errors.root.message}</p>}

            <div className="grid gap-6 xl:grid-cols-2">
                {/* ---------- Fix-by days ---------- */}
                <SectionCard icon={Timer} title="Fix-by days per severity" description="Default target date = the day it is sent + these days (the office can change it)">
                    <ul className="divide-y divide-border">
                        {SEVERITIES.map((s) => (
                            <li key={s.key} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                                <div>
                                    <p className="font-medium text-ink">{s.label}</p>
                                    <p className="text-caption text-ink-3">{s.hint}</p>
                                </div>
                                <Field label="Days" htmlFor={`days-${s.key}`} error={errors.targetDays?.[s.key]?.message} className="w-28">
                                    <input
                                        id={`days-${s.key}`}
                                        type="number"
                                        min={1}
                                        max={365}
                                        disabled={readOnly}
                                        {...register(`targetDays.${s.key}`, { valueAsNumber: true })}
                                        className={cn(inputClass, "h-9")}
                                    />
                                </Field>
                            </li>
                        ))}
                    </ul>
                </SectionCard>

                {/* ---------- DLP + inspection ---------- */}
                <SectionCard icon={CalendarRange} title="Defect Liability Period" description="Defaults for new periods and the contractor loop">
                    <div className="space-y-5">
                        <Field label="Default DLP length (months)" htmlFor="defaultDlpMonths" error={errors.defaultDlpMonths?.message} hint="End date = handover + these months when left empty (usually 12)" className="w-64">
                            <input id="defaultDlpMonths" type="number" min={1} max={120} disabled={readOnly} {...register("defaultDlpMonths", { valueAsNumber: true })} className={cn(inputClass, "h-9")} />
                        </Field>
                        <Controller
                            control={control}
                            name="requireInspectionBeforeRectified"
                            render={({ field }) => (
                                <Switch
                                    checked={field.value}
                                    onChange={field.onChange}
                                    label="Joint inspection before “Rectified”"
                                    description="A defect can be marked rectified only after at least one joint inspection with the contractor"
                                    disabled={readOnly}
                                />
                            )}
                        />
                    </div>
                </SectionCard>
            </div>

            <LastSaved updatedAt={saved.updatedAt} updatedByName={saved.updatedByName} />
        </form>
    );
}
