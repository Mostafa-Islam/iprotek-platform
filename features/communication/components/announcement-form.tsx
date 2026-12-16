"use client";
/**
 * File: features/communication/components/announcement-form.tsx
 * Purpose: New / Edit Announcement form (one form for both — pass "announcement" to edit, Step 42): title, text, priority, pinned, first
 *          and last day (empty = until it is archived), audience. It saves a draft; image and publishing are on its page.
 */
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarDays, Megaphone, UsersRound } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import FormSection from "@/components/ui/form/form-section";
import Switch from "@/components/ui/form/switch";
import { useTimeZone } from "@/lib/time-zone";
import { cn } from "@/lib/utils";
import { createAnnouncement, updateAnnouncement } from "../actions";
import { toAnnouncementForm, toAnnouncementPayload } from "../payload";
import { announcementFormSchema, type AnnouncementFormValues } from "../schema";
import type { Announcement, FormOptions } from "../types";
import AudiencePicker from "./audience-picker";
import { FormFooter } from "./parts";
import RichTextField from "./rich-text-field";

type AnnouncementFormProps = { options: FormOptions; announcement?: Announcement; onCancel: () => void; onSaved: (id: string) => void };

export default function AnnouncementForm({ options, announcement, onCancel, onSaved }: AnnouncementFormProps) {
    const tz = useTimeZone();
    const {
        register,
        control,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<AnnouncementFormValues>({ resolver: zodResolver(announcementFormSchema), mode: "onTouched", defaultValues: toAnnouncementForm(announcement, tz) });

    // Save (create or update); API errors go to the footer
    const onSubmit = async (values: AnnouncementFormValues) => {
        const payload = toAnnouncementPayload(values);
        if (announcement) {
            const result = await updateAnnouncement(announcement.id, payload);
            return result.ok ? onSaved(announcement.id) : setError("root", { message: result.error });
        }
        const result = await createAnnouncement(payload);
        return result.ok ? onSaved(result.data.id) : setError("root", { message: result.error });
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex max-h-[calc(90vh-80px)] flex-col">
            <div className="flex-1 space-y-8 overflow-y-auto p-6">
                {/* ---------- Text ---------- */}
                <FormSection icon={Megaphone} title="Announcement">
                    <Field label="Title" htmlFor="title" required error={errors.title?.message}>
                        <input id="title" dir="auto" {...register("title")} aria-invalid={!!errors.title} className={cn(inputClass, "h-10")} />
                    </Field>
                    <Field label="Text" htmlFor="body" required error={errors.body?.message}>
                        <Controller control={control} name="body" render={({ field }) => <RichTextField id="body" value={field.value} onChange={field.onChange} onBlur={field.onBlur} invalid={!!errors.body} />} />
                    </Field>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Priority" htmlFor="priority">
                            <select id="priority" {...register("priority")} className={cn(inputClass, "h-10")}>
                                <option value="NORMAL">Normal</option>
                                <option value="IMPORTANT">Important</option>
                            </select>
                        </Field>
                        <div className="sm:pt-7">
                            <Controller control={control} name="pinned" render={({ field }) => <Switch checked={field.value} onChange={field.onChange} label="Pinned" description="Stays on top of the residents' home" />} />
                        </div>
                    </div>
                </FormSection>

                {/* ---------- When ---------- */}
                <FormSection icon={CalendarDays} title="When residents see it">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="First day" htmlFor="startsOn" required error={errors.startsOn?.message}>
                            <input id="startsOn" type="date" {...register("startsOn")} aria-invalid={!!errors.startsOn} className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="Last day" htmlFor="endsOn" error={errors.endsOn?.message} hint="Empty = until you archive it">
                            <input id="endsOn" type="date" {...register("endsOn")} aria-invalid={!!errors.endsOn} className={cn(inputClass, "h-10")} />
                        </Field>
                    </div>
                </FormSection>

                {/* ---------- Who ---------- */}
                <FormSection icon={UsersRound} title="Who it is for">
                    <Controller control={control} name="audience" render={({ field }) => <AudiencePicker value={field.value} onChange={field.onChange} options={options} />} />
                    {errors.audience && <p className="text-caption text-danger-ink">{errors.audience.message ?? errors.audience.root?.message}</p>}
                </FormSection>
            </div>

            {/* ---------- Footer ---------- */}
            <div className="border-t border-border px-6 py-4">
                <FormFooter error={errors.root?.message} pending={isSubmitting} label={announcement ? "Save Changes" : "Save Draft"} onCancel={onCancel} />
            </div>
        </form>
    );
}
