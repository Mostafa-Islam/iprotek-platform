"use client";
/**
 * File: features/settings/components/inspections-settings-form.tsx
 * Purpose: Settings → Resident Services, second card (Step 43, key "inspections"): the checklist of new move-in / move-out forms — rooms
 *          with their items (one per line), the keys / access cards to count — and "email the signed form". Forms that exist already
 *          keep their own checklist; a move-out form takes the one of its move-in form.
 */
import { useState } from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ClipboardCheck, Plus, Trash2 } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import Switch from "@/components/ui/form/switch";
import SectionCard from "@/components/ui/section-card";
import { cn } from "@/lib/utils";
import { saveSetting } from "../actions";
import { inspectionsFormSchema, toInspectionsForm, toInspectionsSettings, type InspectionsFormValues, type InspectionsSettings } from "../schema";
import type { SettingResult } from "../types";
import EditButtons from "./edit-buttons";
import LastSaved from "./last-saved";

export default function InspectionsSettingsForm({ initial, canEdit }: { initial: SettingResult<InspectionsSettings>; canEdit: boolean }) {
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
    } = useForm<InspectionsFormValues>({ resolver: zodResolver(inspectionsFormSchema), defaultValues: toInspectionsForm(initial.value) });
    const rooms = useFieldArray({ control, name: "rooms" });

    const onSubmit = async (values: InspectionsFormValues) => {
        const result = await saveSetting("inspections", toInspectionsSettings(values));
        if (!result.ok) return setError("root", { message: result.error });
        setSaved(result.data);
        reset(toInspectionsForm(result.data.value));
        setEditing(false);
        setDone(true);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <SectionCard icon={ClipboardCheck} title="Move-in / move-out forms" description="The checklist of new forms — existing forms keep theirs">
                <div className="space-y-5">
                    <Controller control={control} name="emailSignedForm" render={({ field }) => <Switch checked={field.value} onChange={field.onChange} disabled={!editing} label="Email the signed form to the resident" description="With the PDF attached. A resident who moved out can't open the portal any more, so this is how they get their copy" />} />

                    {/* ---------- Rooms ---------- */}
                    <div className="grid gap-4 sm:grid-cols-2">
                        {rooms.fields.map((r, i) => (
                            <div key={r.id} className="space-y-2 rounded-control border border-border p-4">
                                <div className="flex items-center gap-2">
                                    <input aria-label="Room" placeholder="Room" {...register(`rooms.${i}.name`)} disabled={!editing} aria-invalid={!!errors.rooms?.[i]?.name} className={cn(inputClass, "h-9 font-medium")} />
                                    {editing && (
                                        <button type="button" onClick={() => rooms.remove(i)} aria-label={`Remove ${r.name || "room"}`} className="rounded-control p-2 text-ink-3 hover:bg-bg">
                                            <Trash2 className="size-4" />
                                        </button>
                                    )}
                                </div>
                                <Field label="Items, one per line" htmlFor={`items-${i}`} error={errors.rooms?.[i]?.name?.message ?? errors.rooms?.[i]?.items?.message}>
                                    <textarea id={`items-${i}`} rows={5} {...register(`rooms.${i}.items`)} disabled={!editing} aria-invalid={!!errors.rooms?.[i]?.items} className={cn(inputClass, "py-2")} />
                                </Field>
                            </div>
                        ))}
                    </div>
                    {(errors.rooms?.root ?? errors.rooms)?.message && <p className="text-small text-danger">{(errors.rooms?.root ?? errors.rooms)?.message}</p>}
                    {editing && (
                        <button type="button" onClick={() => rooms.append({ name: "", items: "" })} className="inline-flex h-9 items-center gap-2 rounded-control border border-border px-4 text-small font-medium text-ink-2 hover:bg-bg">
                            <Plus className="size-4" /> Add room
                        </button>
                    )}

                    <Field label="Keys and access cards to count, one per line" htmlFor="keys" error={errors.keys?.message}>
                        <textarea id="keys" rows={4} {...register("keys")} disabled={!editing} className={cn(inputClass, "py-2")} />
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
                            reset(toInspectionsForm(saved.value));
                            setEditing(false);
                        }}
                    />
                </div>
            </SectionCard>
            <LastSaved updatedAt={saved.updatedAt} updatedByName={saved.updatedByName} />
        </form>
    );
}
