"use client";
/**
 * File: features/settings/components/leasing-emails-form.tsx
 * Purpose: Settings → Email, second card (Step 41, key "leasing-emails", module "leasing"): the monthly owner report (on / off, day
 *          of the month) and the overdue rent notices (on / off, reminder days). Both are off until the company switches them
 *          on. Read-only until "Edit" (needs "settings.edit").
 */
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Send } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import Switch from "@/components/ui/form/switch";
import SectionCard from "@/components/ui/section-card";
import { cn } from "@/lib/utils";
import { saveSetting } from "../actions";
import { leasingEmailsSchema, type LeasingEmails } from "../schema";
import type { SettingResult } from "../types";
import EditButtons from "./edit-buttons";
import LastSaved from "./last-saved";

export default function LeasingEmailsForm({ initial, canEdit }: { initial: SettingResult<LeasingEmails>; canEdit: boolean }) {
    const [saved, setSaved] = useState<SettingResult<LeasingEmails>>(initial);
    const [editing, setEditing] = useState(false);
    const [done, setDone] = useState(false);
    const {
        control,
        register,
        handleSubmit,
        reset,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<LeasingEmails>({ resolver: zodResolver(leasingEmailsSchema), mode: "onChange", defaultValues: initial.value });

    // Save the whole value, then back to read-only
    const onSubmit = async (values: LeasingEmails) => {
        const result = await saveSetting("leasing-emails", values);
        if (!result.ok) return setError("root", { message: result.error });
        setSaved(result.data);
        reset(result.data.value);
        setEditing(false);
        setDone(true);
    };

    // Small whole-number field
    const number = (name: "ownerReportDay" | "reminder1Days" | "reminder2Days", label: string, max: number, hint: string) => (
        <Field label={label} htmlFor={name} error={errors[name]?.message} hint={hint}>
            <input id={name} type="number" min={1} max={max} disabled={!editing} {...register(name, { valueAsNumber: true })} className={cn(inputClass, "h-9")} />
        </Field>
    );

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <SectionCard icon={Send} title="Automatic emails — Leasing" description="Sent between 08:00 and 20:00, your time zone">
                <div className="space-y-5">
                    {/* ---------- Monthly owner report ---------- */}
                    <Controller
                        control={control}
                        name="ownerReport"
                        render={({ field }) => <Switch checked={field.value} onChange={field.onChange} label="Monthly owner report" description="A PDF for each owner with an email address, about the month before. It waits until the owner invoice is issued." disabled={!editing} />}
                    />
                    <div className="grid gap-4 sm:grid-cols-2">{number("ownerReportDay", "Day of the month", 28, "From this day on, for the month before")}</div>

                    {/* ---------- Overdue rent ---------- */}
                    <div className="space-y-4 border-t border-border pt-5">
                        <Controller
                            control={control}
                            name="rentNotices"
                            render={({ field }) => <Switch checked={field.value} onChange={field.onChange} label="Overdue rent notices" description="To the Master Tenant when the rent becomes overdue (after the grace days), then two reminders. Old debts get no notice." disabled={!editing} />}
                        />
                        <div className="grid gap-4 sm:grid-cols-2">
                            {number("reminder1Days", "First reminder after (days)", 60, "Counted from the day it became overdue")}
                            {number("reminder2Days", "Second reminder after (days)", 60, "Later than the first one")}
                        </div>
                    </div>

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
