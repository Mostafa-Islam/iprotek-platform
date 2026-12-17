"use client";
/**
 * File: features/settings/components/ratings-settings-form.tsx
 * Purpose: Settings → Ratings (Step 43, key "ratings", core): an email to the office when a resident gives 1 or 2 stars — to the address of
 *          the building, else to the default one. Off until the company switches it on; low ratings always show on the dashboard.
 */
import { useState } from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Star, Trash2 } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import Switch from "@/components/ui/form/switch";
import SectionCard from "@/components/ui/section-card";
import { cn } from "@/lib/utils";
import { saveSetting } from "../actions";
import { ratingsSettingsSchema, type RatingsSettings } from "../schema";
import type { SettingResult } from "../types";
import EditButtons from "./edit-buttons";
import LastSaved from "./last-saved";

type RatingsSettingsFormProps = { initial: SettingResult<RatingsSettings>; buildings: { id: string; name: string }[]; canEdit: boolean };

export default function RatingsSettingsForm({ initial, buildings, canEdit }: RatingsSettingsFormProps) {
    const [saved, setSaved] = useState(initial);
    const [editing, setEditing] = useState(false);
    const [done, setDone] = useState(false);
    const {
        control,
        register,
        handleSubmit,
        reset,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<RatingsSettings>({ resolver: zodResolver(ratingsSettingsSchema), defaultValues: initial.value });
    const rows = useFieldArray({ control, name: "buildingEmails" });

    const onSubmit = async (values: RatingsSettings) => {
        const result = await saveSetting("ratings", values);
        if (!result.ok) return setError("root", { message: result.error });
        setSaved(result.data);
        reset(result.data.value);
        setEditing(false);
        setDone(true);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <SectionCard icon={Star} title="Low ratings" description="1 or 2 stars — they always show on the dashboard and the Ratings page">
                <div className="space-y-5">
                    <Controller control={control} name="lowRatingEmail" render={({ field }) => <Switch checked={field.value} onChange={field.onChange} disabled={!editing} label="Email the office" description="One email per low rating, with the job, the resident and the comment" />} />
                    <Field label="Default address" htmlFor="defaultEmail" error={errors.defaultEmail?.message} hint="For buildings without their own address. Empty = no email for them">
                        <input id="defaultEmail" type="email" {...register("defaultEmail")} disabled={!editing} aria-invalid={!!errors.defaultEmail} className={cn(inputClass, "h-10")} />
                    </Field>

                    {/* ---------- One address per building ---------- */}
                    <Field label="Address of a building's office" error={(errors.buildingEmails?.root ?? errors.buildingEmails)?.message}>
                        <div className="space-y-2">
                            {rows.fields.length === 0 && <p className="text-small text-ink-3">Every building uses the default address.</p>}
                            {rows.fields.map((r, i) => {
                                const problem = errors.buildingEmails?.[i]?.buildingId?.message ?? errors.buildingEmails?.[i]?.email?.message;
                                return (
                                    <div key={r.id}>
                                        <div className="flex gap-2">
                                            <select aria-label="Building" {...register(`buildingEmails.${i}.buildingId`)} disabled={!editing} className={cn(inputClass, "h-10")}>
                                                <option value="">Choose a building</option>
                                                {buildings.map((b) => (
                                                    <option key={b.id} value={b.id}>
                                                        {b.name}
                                                    </option>
                                                ))}
                                            </select>
                                            <input aria-label="Email address" type="email" {...register(`buildingEmails.${i}.email`)} disabled={!editing} className={cn(inputClass, "h-10")} />
                                            {editing && (
                                                <button type="button" onClick={() => rows.remove(i)} aria-label="Remove address" className="rounded-control p-2 text-ink-3 hover:bg-bg">
                                                    <Trash2 className="size-4" />
                                                </button>
                                            )}
                                        </div>
                                        {problem && <p className="mt-1 text-caption text-danger-ink">{problem}</p>}
                                    </div>
                                );
                            })}
                            {editing && (
                                <button type="button" onClick={() => rows.append({ buildingId: "", email: "" })} className="inline-flex h-9 items-center gap-2 rounded-control border border-border px-4 text-small font-medium text-ink-2 hover:bg-bg">
                                    <Plus className="size-4" /> Add building
                                </button>
                            )}
                        </div>
                    </Field>
                    <EditButtons
                        canEdit={canEdit}
                        editing={editing}
                        saving={isSubmitting}
                        saved={done}
                        error={errors.root?.message}
                        onEdit={() => {
                            setDone(false);
                            setEditing(true);
                        }}
                        onCancel={() => {
                            reset(saved.value);
                            setEditing(false);
                        }}
                    />
                </div>
            </SectionCard>
            <LastSaved updatedAt={saved.updatedAt} updatedByName={saved.updatedByName} />
        </form>
    );
}
