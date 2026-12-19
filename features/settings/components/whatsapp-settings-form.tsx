"use client";
/**
 * File: features/settings/components/whatsapp-settings-form.tsx
 * Purpose: Settings → WhatsApp (Step 44, key "whatsapp"): on / off, provider, phone number, status messages and the approved template names.
 */
import { useState } from "react";
import { Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Copy, MessageCircle, Webhook } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import Switch from "@/components/ui/form/switch";
import SectionCard from "@/components/ui/section-card";
import { cn } from "@/lib/utils";
import { whatsappSettingsSchema, type WhatsAppSettings } from "../schema";
import type { SettingResult } from "../types";
import SettingForm from "./setting-form";

const TEMPLATES = [
    { key: "approved", label: "Request approved" },
    { key: "converted", label: "Work is planned" },
    { key: "done", label: "Work is done" },
    { key: "rejected", label: "Request not accepted" },
] as const;

export default function WhatsAppSettingsForm({ initial, canEdit }: { initial: SettingResult<WhatsAppSettings>; canEdit: boolean }) {
    return (
        <SettingForm settingKey="whatsapp" initial={initial} resolver={zodResolver(whatsappSettingsSchema)} canEdit={canEdit} icon={MessageCircle} title="WhatsApp" description="Needs a WhatsApp Business number and a Meta app">
            {({ register, control, formState: { errors } }, editing) => (
                <>
                    <Controller control={control} name="enabled" render={({ field }) => <Switch checked={field.value} onChange={field.onChange} disabled={!editing} label="Answer messages on WhatsApp" description="Residents and staff are found by the phone number in their record" />} />
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Provider" htmlFor="provider">
                            <select id="provider" disabled={!editing} {...register("provider")} className={cn(inputClass, "h-10")}>
                                <option value="meta">WhatsApp Cloud API (Meta)</option>
                                <option value="fake">Demo (tests only)</option>
                            </select>
                        </Field>
                        <Field label="Phone number ID" htmlFor="phoneNumberId" error={errors.phoneNumberId?.message} hint="From the Meta app — not the phone number itself">
                            <input id="phoneNumberId" dir="ltr" inputMode="numeric" disabled={!editing} {...register("phoneNumberId")} className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="Number shown to residents" htmlFor="displayNumber" error={errors.displayNumber?.message}>
                            <input id="displayNumber" dir="ltr" placeholder="+974 44123456" disabled={!editing} {...register("displayNumber")} className={cn(inputClass, "h-10")} />
                        </Field>
                    </div>
                    <Controller control={control} name="notifications" render={({ field }) => <Switch checked={field.value} onChange={field.onChange} disabled={!editing} label="Tell residents about their requests on WhatsApp" description="When a request is approved, planned, done or not accepted" />} />
                    <div>
                        <p className="text-small font-medium text-ink-2">Approved templates</p>
                        <p className="mb-3 text-caption text-ink-3">Used when their last message is older than 24 hours. Each one needs two values: the request number and its title. Empty = no WhatsApp message (an email instead, if emails are on)</p>
                        <div className="grid gap-4 sm:grid-cols-2">
                            {TEMPLATES.map((t) => (
                                <Field key={t.key} label={t.label} htmlFor={`t-${t.key}`} error={errors.templates?.[t.key]?.message}>
                                    <input id={`t-${t.key}`} dir="ltr" placeholder="request_approved" disabled={!editing} {...register(`templates.${t.key}`)} className={cn(inputClass, "h-10")} />
                                </Field>
                            ))}
                            <Field label="Template language" htmlFor="templateLanguage" error={errors.templateLanguage?.message} hint="As approved at Meta, e.g. en or ar">
                                <input id="templateLanguage" dir="ltr" disabled={!editing} {...register("templateLanguage")} className={cn(inputClass, "h-10")} />
                            </Field>
                        </div>
                    </div>
                </>
            )}
        </SettingForm>
    );
}

// The address to type at Meta (Webhooks → WhatsApp Business Account → messages)
export function WebhookCard({ url }: { url: string }) {
    const [copied, setCopied] = useState(false);
    return (
        <SectionCard icon={Webhook} title="Webhook" description="Type this address and the verify token at Meta, and subscribe to “messages”">
            <div className="flex flex-wrap items-center gap-2">
                <p dir="ltr" className="flex-1 rounded-control border border-border bg-bg p-2 text-caption break-all text-ink-2">{url}</p>
                <button type="button" onClick={() => void navigator.clipboard.writeText(url).then(() => setCopied(true))} className="inline-flex h-9 items-center gap-2 rounded-control border border-border px-3 text-small font-medium text-ink-2 hover:bg-bg">
                    {copied ? <Check className="size-4" /> : <Copy className="size-4" />} {copied ? "Copied" : "Copy"}
                </button>
            </div>
        </SectionCard>
    );
}
