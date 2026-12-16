"use client";
/**
 * File: features/settings/components/email-settings-form.tsx
 * Purpose: Settings → Email, first card (Step 41, key "email"): the name people see as the sender, and where their answers go.
 *          The address itself belongs to the platform. Read-only until "Edit" (needs "settings.edit").
 */
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import SectionCard from "@/components/ui/section-card";
import { cn } from "@/lib/utils";
import { saveSetting } from "../actions";
import { emailSettingsSchema, type EmailSettings } from "../schema";
import type { SettingResult } from "../types";
import EditButtons from "./edit-buttons";
import LastSaved from "./last-saved";

export default function EmailSettingsForm({ initial, companyName, canEdit }: { initial: SettingResult<EmailSettings>; companyName: string; canEdit: boolean }) {
    const [saved, setSaved] = useState<SettingResult<EmailSettings>>(initial);
    const [editing, setEditing] = useState(false);
    const [done, setDone] = useState(false);
    const {
        register,
        handleSubmit,
        reset,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<EmailSettings>({ resolver: zodResolver(emailSettingsSchema), mode: "onTouched", defaultValues: initial.value });

    // Save the whole value, then back to read-only
    const onSubmit = async (values: EmailSettings) => {
        const result = await saveSetting("email", values);
        if (!result.ok) return setError("root", { message: result.error });
        setSaved(result.data);
        reset(result.data.value);
        setEditing(false);
        setDone(true);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <SectionCard icon={Mail} title="Sender" description="Used on every email we send for your company">
                <div className="space-y-5">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Sender name" htmlFor="senderName" error={errors.senderName?.message} hint="Empty = your company's display name">
                            <input id="senderName" placeholder={companyName} disabled={!editing} {...register("senderName")} className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="Reply-to address" htmlFor="replyTo" error={errors.replyTo?.message} hint="Answers of owners and tenants go here">
                            <input id="replyTo" type="email" dir="ltr" placeholder="office@company.qa" disabled={!editing} {...register("replyTo")} className={cn(inputClass, "h-10")} />
                        </Field>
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
