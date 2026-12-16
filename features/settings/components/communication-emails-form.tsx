"use client";
/**
 * File: features/settings/components/communication-emails-form.tsx
 * Purpose: Settings → Email, third card (Step 42, key "communication-emails", module "communication"): do newsletters / memos also go
 *          out by email, and are residents told by email when an event is cancelled. Both are off until the company switches them
 *          on; the residents' Messages always get a newsletter. Read-only until "Edit" (needs "settings.edit").
 */
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Megaphone } from "lucide-react";
import Switch from "@/components/ui/form/switch";
import SectionCard from "@/components/ui/section-card";
import { saveSetting } from "../actions";
import { communicationEmailsSchema, type CommunicationEmails } from "../schema";
import type { SettingResult } from "../types";
import EditButtons from "./edit-buttons";
import LastSaved from "./last-saved";

// The two switches
const SWITCHES = [
    { name: "newsletters", label: "Newsletters and memos by email", description: "Each resident with an email address gets one. Switched off: only in the portal's Messages. Nothing already sent is emailed later." },
    { name: "eventCancellations", label: "Cancelled events", description: "Residents who answered \"going\" get an email when you cancel the event." },
] as const;

export default function CommunicationEmailsForm({ initial, canEdit }: { initial: SettingResult<CommunicationEmails>; canEdit: boolean }) {
    const [saved, setSaved] = useState<SettingResult<CommunicationEmails>>(initial);
    const [editing, setEditing] = useState(false);
    const [done, setDone] = useState(false);
    const {
        control,
        handleSubmit,
        reset,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<CommunicationEmails>({ resolver: zodResolver(communicationEmailsSchema), defaultValues: initial.value });

    // Save the whole value, then back to read-only
    const onSubmit = async (values: CommunicationEmails) => {
        const result = await saveSetting("communication-emails", values);
        if (!result.ok) return setError("root", { message: result.error });
        setSaved(result.data);
        reset(result.data.value);
        setEditing(false);
        setDone(true);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <SectionCard icon={Megaphone} title="Emails to residents — Communication" description="Newsletters, memos and events">
                <div className="space-y-5">
                    {SWITCHES.map((s) => (
                        <Controller key={s.name} control={control} name={s.name} render={({ field }) => <Switch checked={field.value} onChange={field.onChange} label={s.label} description={s.description} disabled={!editing} />} />
                    ))}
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
