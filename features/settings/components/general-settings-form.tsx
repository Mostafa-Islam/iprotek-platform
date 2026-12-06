"use client";
/**
 * File: features/settings/components/general-settings-form.tsx
 * Purpose: Settings → General form: display name, time zone, currency, date format, week start + Save.
 *          Stored per company now; applying them across the app (dates, money) comes in a later step.
 *          Without "settings.edit" the fields are read-only and there is no Save button.
 */
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Info, Loader2 } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import { cn } from "@/lib/utils";
import { saveSetting } from "../actions";
import { generalSettingsSchema, type GeneralSettings } from "../schema";
import { CURRENCIES, DATE_FORMATS, TIMEZONES, WEEK_STARTS, type SettingResult } from "../types";
import LastSaved from "./last-saved";

type GeneralSettingsFormProps = {
    initial: SettingResult<GeneralSettings>;
    companyName: string;   // shown when the display name is empty
    canEdit: boolean;
};

export default function GeneralSettingsForm({ initial, companyName, canEdit }: GeneralSettingsFormProps) {
    const [saved, setSaved] = useState<SettingResult<GeneralSettings>>(initial);
    const [message, setMessage] = useState<string | null>(null);

    const {
        register,
        handleSubmit,
        reset,
        setError,
        formState: { errors, isSubmitting, isDirty },
    } = useForm<GeneralSettings>({
        resolver: zodResolver(generalSettingsSchema),
        mode: "onTouched",
        defaultValues: initial.value,
    });

    // An old time zone that is not in the short list stays selectable
    const timezones: string[] = TIMEZONES.some((t) => t === initial.value.timezone) ? [...TIMEZONES] : [initial.value.timezone, ...TIMEZONES];

    // Save the whole value; the form becomes "clean" again with the saved values
    const onSubmit = async (values: GeneralSettings) => {
        setMessage(null);
        const result = await saveSetting("general", values);
        if (!result.ok) return setError("root", { message: result.error });
        setSaved(result.data);
        reset(result.data.value);
        setMessage("Settings saved");
    };

    // Small select with a fixed list
    const select = (name: "timezone" | "currency" | "dateFormat" | "weekStart", label: string, options: readonly string[]) => (
        <Field label={label} htmlFor={name} required error={errors[name]?.message}>
            <select id={name} {...register(name)} disabled={!canEdit} className={cn(inputClass, "h-10")}>
                {options.map((o) => (
                    <option key={o} value={o}>
                        {o}
                    </option>
                ))}
            </select>
        </Field>
    );

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
            <div className="space-y-5 p-6">
                <Field label="Company Display Name" htmlFor="companyDisplayName" hint="Leave empty to use the registered company name" error={errors.companyDisplayName?.message}>
                    <input id="companyDisplayName" {...register("companyDisplayName")} disabled={!canEdit} placeholder={companyName} className={cn(inputClass, "h-10")} />
                </Field>

                <div className="grid gap-4 sm:grid-cols-2">
                    {select("timezone", "Time Zone", timezones)}
                    {select("currency", "Currency", CURRENCIES)}
                    {select("dateFormat", "Date Format", DATE_FORMATS)}
                    {select("weekStart", "Week Starts On", WEEK_STARTS)}
                </div>

                {/* Honest note: stored now, used across the app later */}
                <p className="flex items-start gap-2 rounded-control border border-primary-100 bg-primary-50/60 px-3 py-2 text-small text-ink-2">
                    <Info className="mt-0.5 size-4 shrink-0 text-primary-600" />
                    These values are saved for your company. Dates and amounts across the platform will follow them in a later update.
                </p>
            </div>

            {/* ---------- Footer ---------- */}
            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border bg-bg/60 px-6 py-4">
                <div className="me-auto">
                    <LastSaved updatedAt={saved.updatedAt} updatedByName={saved.updatedByName} />
                </div>

                {errors.root && <p role="alert" className="text-small font-medium text-danger">{errors.root.message}</p>}
                {message && !isDirty && (
                    <p role="status" className="flex items-center gap-1.5 text-small font-medium text-success-ink">
                        <CheckCircle2 className="size-4" />
                        {message}
                    </p>
                )}

                {canEdit && (
                    <button type="submit" disabled={isSubmitting || !isDirty} className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60">
                        {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                        Save Changes
                    </button>
                )}
            </div>
        </form>
    );
}
