"use client";
/**
 * File: features/communication/components/event-form.tsx
 * Purpose: New / Edit Event form (one form for both — pass "event" to edit, Step 42): title, description, place (a common area, or free
 *          text), start / end (company time), answers (last day, places), audience. It saves a draft; image and publishing are
 *          on its page.
 */
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarCheck2, CalendarDays, PartyPopper, UsersRound } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import FormSection from "@/components/ui/form/form-section";
import Switch from "@/components/ui/form/switch";
import { useTimeZone } from "@/lib/time-zone";
import { cn } from "@/lib/utils";
import { createEvent, updateEvent } from "../actions";
import { toEventForm, toEventPayload } from "../payload";
import { eventFormSchema, type EventFormValues } from "../schema";
import type { CommunityEvent, FormOptions } from "../types";
import AudiencePicker from "./audience-picker";
import { FormFooter } from "./parts";
import RichTextField from "./rich-text-field";

type EventFormProps = { options: FormOptions; event?: CommunityEvent; onCancel: () => void; onSaved: (id: string) => void };

export default function EventForm({ options, event, onCancel, onSaved }: EventFormProps) {
    const tz = useTimeZone();
    const {
        register,
        control,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<EventFormValues>({ resolver: zodResolver(eventFormSchema), mode: "onTouched", defaultValues: toEventForm(event, tz) });
    const [placeUnitId, rsvpEnabled] = useWatch({ control, name: ["placeUnitId", "rsvpEnabled"] });
    // The saved area may be outside the lists of this user (another building)
    const knownArea = !event?.placeUnitId || options.buildings.some((b) => b.areas.some((a) => a.id === event.placeUnitId));

    // Save (create or update); API errors go to the footer
    const onSubmit = async (values: EventFormValues) => {
        const payload = toEventPayload(values);
        if (event) {
            const result = await updateEvent(event.id, payload);
            return result.ok ? onSaved(event.id) : setError("root", { message: result.error });
        }
        const result = await createEvent(payload);
        return result.ok ? onSaved(result.data.id) : setError("root", { message: result.error });
    };

    // One datetime-local field
    const time = (name: "startsAt" | "endsAt" | "rsvpDeadline", label: string, required: boolean, hint?: string) => (
        <Field label={label} htmlFor={name} required={required} error={errors[name]?.message} hint={hint}>
            <input id={name} type="datetime-local" {...register(name)} aria-invalid={!!errors[name]} className={cn(inputClass, "h-10")} />
        </Field>
    );

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex max-h-[calc(90vh-80px)] flex-col">
            <div className="flex-1 space-y-8 overflow-y-auto p-6">
                {/* ---------- Event ---------- */}
                <FormSection icon={PartyPopper} title="Event">
                    <Field label="Title" htmlFor="title" required error={errors.title?.message}>
                        <input id="title" dir="auto" {...register("title")} aria-invalid={!!errors.title} className={cn(inputClass, "h-10")} />
                    </Field>
                    <Field label="Description" htmlFor="description" required error={errors.description?.message}>
                        <Controller control={control} name="description" render={({ field }) => <RichTextField id="description" value={field.value} onChange={field.onChange} onBlur={field.onBlur} invalid={!!errors.description} rows={6} />} />
                    </Field>
                </FormSection>

                {/* ---------- When and where ---------- */}
                <FormSection icon={CalendarDays} title="When and where">
                    <div className="grid gap-4 sm:grid-cols-2">
                        {time("startsAt", "Starts", true, `Company time (${tz})`)}
                        {time("endsAt", "Ends", true)}
                        <Field label="Common area" htmlFor="placeUnitId">
                            <select id="placeUnitId" {...register("placeUnitId")} className={cn(inputClass, "h-10")}>
                                <option value="">Another place (type it)</option>
                                {!knownArea && <option value={event!.placeUnitId!}>{event!.placeText}</option>}
                                {options.buildings
                                    .filter((b) => b.areas.length > 0)
                                    .map((b) => (
                                        <optgroup key={b.id} label={b.name}>
                                            {b.areas.map((a) => (
                                                <option key={a.id} value={a.id}>
                                                    {a.number} — {a.type.replace(/[-_]/g, " ")}
                                                </option>
                                            ))}
                                        </optgroup>
                                    ))}
                            </select>
                        </Field>
                        {!placeUnitId && (
                            <Field label="Place" htmlFor="placeText" required error={errors.placeText?.message}>
                                <input id="placeText" dir="auto" placeholder="e.g. Garden beside the main gate" {...register("placeText")} aria-invalid={!!errors.placeText} className={cn(inputClass, "h-10")} />
                            </Field>
                        )}
                    </div>
                </FormSection>

                {/* ---------- Answers ---------- */}
                <FormSection icon={CalendarCheck2} title="Answers">
                    <Controller control={control} name="rsvpEnabled" render={({ field }) => <Switch checked={field.value} onChange={field.onChange} label="Residents answer going / not going" description="With the number of guests they bring" />} />
                    {rsvpEnabled && (
                        <div className="grid gap-4 sm:grid-cols-2">
                            {time("rsvpDeadline", "Answer before", false, "Empty = until the event starts")}
                            <Field label="Places" htmlFor="capacity" error={errors.capacity?.message} hint="Guests included. Empty = no limit">
                                <input id="capacity" inputMode="numeric" {...register("capacity")} aria-invalid={!!errors.capacity} className={cn(inputClass, "h-10")} />
                            </Field>
                        </div>
                    )}
                </FormSection>

                {/* ---------- Who ---------- */}
                <FormSection icon={UsersRound} title="Who is invited">
                    <Controller control={control} name="audience" render={({ field }) => <AudiencePicker value={field.value} onChange={field.onChange} options={options} />} />
                    {errors.audience && <p className="text-caption text-danger-ink">{errors.audience.message ?? errors.audience.root?.message}</p>}
                </FormSection>
            </div>

            {/* ---------- Footer ---------- */}
            <div className="border-t border-border px-6 py-4">
                <FormFooter error={errors.root?.message} pending={isSubmitting} label={event ? "Save Changes" : "Save Draft"} onCancel={onCancel} />
            </div>
        </form>
    );
}
