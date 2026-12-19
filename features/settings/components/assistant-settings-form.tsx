"use client";
/**
 * File: features/settings/components/assistant-settings-form.tsx
 * Purpose: Settings → Assistant (Step 44, key "assistant"): on / off, provider, model, daily limit, tone, amounts. The fixed safety rules
 *          aren't here: the office's text can only add a tone and topics to decline.
 */
import { Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Bot } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import Switch from "@/components/ui/form/switch";
import { cn } from "@/lib/utils";
import { ASSISTANT_MODELS, assistantSettingsSchema, type AssistantSettings } from "../schema";
import type { SettingResult } from "../types";
import SettingForm from "./setting-form";

export default function AssistantSettingsForm({ initial, canEdit }: { initial: SettingResult<AssistantSettings>; canEdit: boolean }) {
    return (
        <SettingForm settingKey="assistant" initial={initial} resolver={zodResolver(assistantSettingsSchema)} canEdit={canEdit} icon={Bot} title="Assistant" description="Residents' messages and the data its tools read go to the provider (Anthropic) outside Qatar">
            {({ register, control, formState: { errors } }, editing) => (
                <>
                    <Controller control={control} name="enabled" render={({ field }) => <Switch checked={field.value} onChange={field.onChange} disabled={!editing} label="Residents can ask the assistant" description="Needs a key below (or iProtek's key, when iProtek allowed it)" />} />
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Provider" htmlFor="provider">
                            <select id="provider" disabled={!editing} {...register("provider")} className={cn(inputClass, "h-10")}>
                                <option value="anthropic">Anthropic (Claude)</option>
                                <option value="fake">Demo answers (tests only)</option>
                            </select>
                        </Field>
                        <Field label="Model" htmlFor="model" hint="Haiku = fast and low cost">
                            <select id="model" disabled={!editing} {...register("model")} className={cn(inputClass, "h-10")}>
                                {ASSISTANT_MODELS.map((m) => (
                                    <option key={m.value} value={m.value}>
                                        {m.label}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field label="Messages per resident and day" htmlFor="dailyLimit" error={errors.dailyLimit?.message}>
                            <input id="dailyLimit" type="number" disabled={!editing} {...register("dailyLimit", { valueAsNumber: true })} aria-invalid={!!errors.dailyLimit} className={cn(inputClass, "h-10")} />
                        </Field>
                    </div>
                    <Field label="Tone and extra rules" htmlFor="tone" error={errors.tone?.message} hint="e.g. 'Be formal. Don't talk about the new tower.' It can't change the safety rules">
                        <textarea id="tone" rows={4} disabled={!editing} {...register("tone")} className={cn(inputClass, "py-2")} />
                    </Field>
                    <Controller control={control} name="showAmounts" render={({ field }) => <Switch checked={field.value} onChange={field.onChange} disabled={!editing} label="It may tell residents their own rent" description="Off = the lease summary has dates and terms only" />} />
                </>
            )}
        </SettingForm>
    );
}
