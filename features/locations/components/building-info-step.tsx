"use client";
/**
 * File: features/locations/components/building-info-step.tsx
 * Purpose: Step 1 of "Add Building" — name (English + Arabic), code, type,
 * description, tags, images and attachments. Reads the shared form with useFormContext().
 * Also used by "Edit Building" (edit prop): code is read-only and not auto-filled,
 * and fields the API doesn't save yet (description, tags, images, attachments) are hidden.
 */
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { Paperclip, Upload } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import FileDrop from "@/components/ui/form/file-drop";
import TagInput from "@/components/ui/form/tag-input";
import { cn } from "@/lib/utils";
import { BUILDING_TYPES, type BuildingStepsInput } from "../schema";

// "Pearl Tower" → "PT", "Lusail Marina Heights" → "LMH" (suggested code)
const initials = (name: string) =>
    name
        .split(/\s+/)
        .filter(Boolean)
        .map((w) => w[0])
        .join("")
        .toUpperCase()
        .slice(0, 6);

type BuildingInfoStepProps = { edit?: boolean }; // true = Edit Building form

export default function BuildingInfoStep({ edit = false }: BuildingInfoStepProps) {
    // Get the form from the parent <FormProvider> (Add or Edit form)
    const {
        register,
        control,
        setValue,
        getValues,
        formState: { errors },
    } = useFormContext<BuildingStepsInput>();

    // Live description length for the counter
    const description = useWatch({ control, name: "info.description" });
    const e = errors.info; // shortcut to this step's errors

    return (
        <>
            <div>
                <h3 className="text-h3 font-semibold">Building Information</h3>
                <p className="text-small text-ink-2">Basic building details and classification</p>
            </div>

            {/* Name (English) — on Add, suggests a code when you leave the field and code is empty.
                On Edit, the code never changes, so no suggestion. */}
            <div className="grid gap-4 sm:grid-cols-[1fr_160px]">
                <Field label="Building Name" htmlFor="name" required error={e?.name?.message}>
                    <input
                        id="name"
                        {...register("info.name", {
                            onBlur: (ev) => {
                                if (!edit && !getValues("info.code")) setValue("info.code", initials(ev.target.value), { shouldValidate: true });
                            },
                        })}
                        aria-invalid={!!e?.name}
                        placeholder="e.g. Pearl Tower"
                        className={cn(inputClass, "h-10")}
                    />
                </Field>

                {/* Code — shown and saved in capitals. Read-only on Edit (unit numbers are built from it) */}
                <Field label="Code" htmlFor="code" required error={e?.code?.message} hint={edit ? "Can't be changed" : "Used in unit numbers"}>
                    <input
                        id="code"
                        {...register("info.code", { setValueAs: (v: string) => v.toUpperCase() })}
                        readOnly={edit}
                        aria-invalid={!!e?.code}
                        placeholder="PRL"
                        maxLength={6}
                        className={cn(inputClass, "h-10 font-mono uppercase", edit && "cursor-not-allowed bg-bg text-ink-3")}
                    />
                </Field>
            </div>

            {/* Name (Arabic) — right-to-left input */}
            <Field label="Building Name (Arabic)" htmlFor="nameAr">
                <input id="nameAr" dir="rtl" lang="ar" {...register("info.nameAr")} placeholder="برج اللؤلؤة" className={cn(inputClass, "h-10")} />
            </Field>

            {/* Type */}
            <Field label="Building Type" htmlFor="type" required error={e?.type?.message}>
                <select id="type" {...register("info.type")} aria-invalid={!!e?.type} defaultValue="" className={cn(inputClass, "h-10")}>
                    <option value="" disabled>
                        Select building type
                    </option>
                    {BUILDING_TYPES.map((t) => (
                        <option key={t} value={t}>
                            {t}
                        </option>
                    ))}
                </select>
            </Field>

            {/* ---------- Add only: fields the API doesn't save yet ---------- */}
            {!edit && (
                <>
                    {/* Description with counter */}
                    <Field label="Description" htmlFor="description" hint={`${description?.length ?? 0}/250`} error={e?.description?.message}>
                        <textarea id="description" rows={3} {...register("info.description")} aria-invalid={!!e?.description} className={cn(inputClass, "py-2")} />
                    </Field>

                    {/* Tags */}
                    <Field label="Tags" htmlFor="tags" hint="Add tags to categorize this building">
                        <Controller control={control} name="info.tags" render={({ field }) => <TagInput id="tags" value={field.value ?? []} onChange={field.onChange} />} />
                    </Field>

                    {/* Images (max 5) */}
                    <Field label="Images" error={e?.images?.message}>
                        <Controller
                            control={control}
                            name="info.images"
                            render={({ field }) => (
                                <FileDrop
                                    icon={Upload}
                                    title="Upload building images"
                                    hint="JPEG, PNG, WebP, HEIC • Up to 5 • Max 5MB each"
                                    accept="image/*"
                                    value={field.value ?? []}
                                    onChange={field.onChange}
                                />
                            )}
                        />
                    </Field>

                    {/* Attachments (max 5) */}
                    <Field label="Attachments" error={e?.attachments?.message}>
                        <Controller
                            control={control}
                            name="info.attachments"
                            render={({ field }) => (
                                <FileDrop
                                    icon={Paperclip}
                                    title="Upload attachments"
                                    hint="PDF, DOC, DOCX, XLS, XLSX, DWG • Up to 5 • Max 10MB each"
                                    accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.dwg"
                                    value={field.value ?? []}
                                    onChange={field.onChange}
                                />
                            )}
                        />
                    </Field>
                </>
            )}
        </>
    );
}