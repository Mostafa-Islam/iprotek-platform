"use client";
/**
 * File: features/settings/components/work-order-settings-form.tsx
 * Purpose: Settings → Work Orders: which work-order fields are Required / Optional / Disabled,
 *          and the automation / notification toggles. Opens read-only; "Edit" → Save / Cancel.
 *          Nothing uses these yet — Work Orders (Step 21) will read them.
 *          Without "settings.edit" there is no Edit button.
 */
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Info, ListChecks, Loader2, Pencil, ToggleRight } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import Switch from "@/components/ui/form/switch";
import SectionCard from "@/components/ui/section-card";
import { cn } from "@/lib/utils";
import { saveSetting } from "../actions";
import { workOrderSettingsSchema, type WorkOrderSettings } from "../schema";
import { WORK_ORDER_FIELDS, WORK_ORDER_TOGGLES, type FieldRequirement, type SettingResult } from "../types";
import FieldRequirementControl from "./field-requirement-control";
import LastSaved from "./last-saved";

type WorkOrderSettingsFormProps = { initial: SettingResult<WorkOrderSettings>; canEdit: boolean };

export default function WorkOrderSettingsForm({ initial, canEdit }: WorkOrderSettingsFormProps) {
    const [saved, setSaved] = useState<SettingResult<WorkOrderSettings>>(initial);
    const [editing, setEditing] = useState(false);
    const [message, setMessage] = useState<string | null>(null);

    const {
        control,
        register,
        handleSubmit,
        reset,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<WorkOrderSettings>({
        resolver: zodResolver(workOrderSettingsSchema),
        mode: "onChange",
        defaultValues: initial.value,
    });

    // The "days" input only matters when the reminder is on
    const dueReminder = useWatch({ control, name: "notifyDueBefore.enabled" });

    // Cancel: back to the saved values, read-only again
    const cancel = () => {
        reset(saved.value);
        setEditing(false);
    };

    // Save the whole value, then back to read-only
    const onSubmit = async (values: WorkOrderSettings) => {
        setMessage(null);
        const result = await saveSetting("work-orders", values);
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
                    Nothing uses these settings yet — Work Orders (Step 21) will follow them.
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
                            <button
                                key="save"
                                type="submit"
                                disabled={isSubmitting}
                                className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60"
                            >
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

            {/* API error (e.g. "fields.description: The description can't be disabled") */}
            {errors.root && (
                <p role="alert" className="rounded-control border border-danger-line bg-danger-soft px-4 py-3 text-small font-medium text-danger-ink">
                    {errors.root.message}
                </p>
            )}

            <div className="grid gap-6 xl:grid-cols-2">
                {/* ---------- Fields grid ---------- */}
                <SectionCard icon={ListChecks} title="Work Order Fields" description="Required, optional or hidden on the work-order form">
                    <ul className="divide-y divide-border">
                        {WORK_ORDER_FIELDS.map((f) => (
                            <li key={f.key} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                                <div>
                                    <p className="font-medium text-ink">{f.label}</p>
                                    {"hint" in f && <p className="text-caption text-ink-3">{f.hint}</p>}
                                </div>
                                <Controller
                                    control={control}
                                    name={`fields.${f.key}`}
                                    render={({ field }) => (
                                        <FieldRequirementControl
                                            label={f.label}
                                            value={field.value as FieldRequirement}
                                            onChange={field.onChange}
                                            disabled={readOnly}
                                            allowDisabled={f.key !== "description"}
                                        />
                                    )}
                                />
                            </li>
                        ))}
                    </ul>
                </SectionCard>

                {/* ---------- Toggles ---------- */}
                <SectionCard icon={ToggleRight} title="Automation & Notifications" description="What happens automatically">
                    <div className="space-y-4">
                        {WORK_ORDER_TOGGLES.map((t) => (
                            <Controller
                                key={t.key}
                                control={control}
                                name={t.key}
                                render={({ field }) => <Switch checked={field.value} onChange={field.onChange} label={t.label} description={t.description} disabled={readOnly} />}
                            />
                        ))}

                        {/* Reminder before the due date + number of days */}
                        <div className="flex flex-wrap items-start gap-3">
                            <Controller
                                control={control}
                                name="notifyDueBefore.enabled"
                                render={({ field }) => (
                                    <Switch
                                        checked={field.value}
                                        onChange={field.onChange}
                                        label="Remind before the due date"
                                        description="Assignees get a reminder this many days before the due date"
                                        disabled={readOnly}
                                    />
                                )}
                            />
                            {dueReminder && (
                                <Field label="Days before" htmlFor="dueDays" error={errors.notifyDueBefore?.days?.message} className="w-28">
                                    <input
                                        id="dueDays"
                                        type="number"
                                        min={1}
                                        max={30}
                                        {...register("notifyDueBefore.days", { valueAsNumber: true })}
                                        disabled={readOnly}
                                        aria-invalid={!!errors.notifyDueBefore?.days}
                                        className={cn(inputClass, "h-9")}
                                    />
                                </Field>
                            )}
                        </div>
                    </div>
                </SectionCard>
            </div>

            <LastSaved updatedAt={saved.updatedAt} updatedByName={saved.updatedByName} />
        </form>
    );
}
