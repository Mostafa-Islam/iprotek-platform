"use client";
/**
 * File: features/settings/components/notifications-settings-form.tsx
 * Purpose: Settings → Resident App, notifications (Step 44, key "notifications"): general emails on / off, how long before an event residents
 *          are reminded.
 */
import { Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { BellRing } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import Switch from "@/components/ui/form/switch";
import { cn } from "@/lib/utils";
import { notificationsSettingsSchema, type NotificationsSettings } from "../schema";
import type { SettingResult } from "../types";
import SettingForm from "./setting-form";

export default function NotificationsSettingsForm({ initial, canEdit }: { initial: SettingResult<NotificationsSettings>; canEdit: boolean }) {
    return (
        <SettingForm settingKey="notifications" initial={initial} resolver={zodResolver(notificationsSettingsSchema)} canEdit={canEdit} icon={BellRing} title="Notifications" description="Each resident chooses what to get; the bell in the app always has everything">
            {({ register, control, formState: { errors } }, editing) => (
                <>
                    <Controller control={control} name="emails" render={({ field }) => <Switch checked={field.value} onChange={field.onChange} disabled={!editing} label="Also send notifications by email" description="Requests, bookings, services and classes — for residents who chose email, or when WhatsApp can't deliver. Rent notices and cancelled events keep their own switches" />} />
                    <Field label="Remind residents of an event … hours before" htmlFor="eventReminderHours" error={errors.eventReminderHours?.message}>
                        <input id="eventReminderHours" type="number" disabled={!editing} {...register("eventReminderHours", { valueAsNumber: true })} className={cn(inputClass, "h-10 sm:w-40")} />
                    </Field>
                </>
            )}
        </SettingForm>
    );
}
