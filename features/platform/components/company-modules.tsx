"use client";
/**
 * File: features/platform/components/company-modules.tsx
 * Purpose: Subscriptions of one company: a card per sellable module with on / off, start date, expiry date
 *          (last day included) and notes, and whether it is active today. Turning a module off keeps all its data
 *          and the role permissions (hidden and refused by the API); on again restores them.
 *          "Coming soon" modules can't be turned on. Read-only without platform.companies.modules.
 */
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Blocks, Check, Loader2 } from "lucide-react";
import Badge from "@/components/ui/badge";
import FormattedDate from "@/components/ui/formatted-date";
import Field, { inputClass } from "@/components/ui/form/field";
import Switch from "@/components/ui/form/switch";
import { cn } from "@/lib/utils";
import { useAction } from "@/lib/use-action";
import { setAssistantKey, setCompanyModule } from "../actions";
import { toModuleFormValues, toModulePayload } from "../payload";
import { moduleFormSchema, type ModuleFormValues } from "../schema";
import type { CompanyModuleInfo } from "../types";

type CompanyModulesProps = { companyId: string; modules: CompanyModuleInfo[]; assistantKeyAllowed: boolean; canEdit: boolean };

export default function CompanyModules({ companyId, modules, assistantKeyAllowed, canEdit }: CompanyModulesProps) {
    const { pending, error, run } = useAction();
    return (
        <div className="space-y-4">
            <p className="text-small text-ink-3">
                Core modules (Locations, People, Settings, Reports, Audit Log) are always on. Turning a module off hides it and the API refuses its pages — its
                data and role permissions stay and come back when it is turned on again.
            </p>
            <div className="grid gap-4 lg:grid-cols-2">
                {modules.map((m) => (
                    <ModuleCard key={m.key} companyId={companyId} module={m} canEdit={canEdit && m.built} />
                ))}
            </div>
            {/* AI Assistant (Step 44): who pays for the answers of a company without its own key */}
            {modules.some((m) => m.key === "assistant" && m.enabled) && (
                <div className="rounded-card border border-border bg-surface p-5 shadow-card">
                    <Switch checked={assistantKeyAllowed} disabled={!canEdit || pending} onChange={(allowed) => run(() => setAssistantKey(companyId, allowed))} label="The assistant may use iProtek's AI key" description="Only while the company has no key of its own. iProtek pays for these answers" />
                    {error && <p role="alert" className="mt-2 text-small text-danger">{error}</p>}
                </div>
            )}
        </div>
    );
}

// Today's state as a badge
function StateBadge({ module }: { module: CompanyModuleInfo }) {
    if (!module.built) return <Badge tone="neutral">Coming soon</Badge>;
    if (module.active) return <Badge tone="success" dot>Active today</Badge>;
    if (!module.enabled) return <Badge tone="neutral" dot>Off</Badge>;
    return (
        <Badge tone="warning" dot>
            Not active (dates)
        </Badge>
    );
}

// One module: its form (saved on its own)
function ModuleCard({ companyId, module, canEdit }: { companyId: string; module: CompanyModuleInfo; canEdit: boolean }) {
    const [saved, setSaved] = useState(false);
    const {
        register,
        control,
        handleSubmit,
        setError,
        reset,
        formState: { errors, isSubmitting, isDirty },
    } = useForm<ModuleFormValues>({ resolver: zodResolver(moduleFormSchema), defaultValues: toModuleFormValues(module) });

    const onSubmit = async (values: ModuleFormValues) => {
        const result = await setCompanyModule(companyId, module.key, toModulePayload(values));
        if (!result.ok) return setError("root", { message: result.error });
        reset(values);
        setSaved(true);
        setTimeout(() => setSaved(false), 2500);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className={cn("space-y-4 rounded-card border border-border bg-surface p-5 shadow-card", !module.built && "opacity-60")}>
            {/* ---------- Header ---------- */}
            <div className="flex items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-control bg-indigo-soft text-indigo">
                    <Blocks className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                    <p className="font-semibold text-ink">{module.label}</p>
                    <p className="text-caption text-ink-3">
                        {module.updatedAt ? (
                            <>
                                Changed <FormattedDate value={module.updatedAt} />
                                {module.updatedByName && ` by ${module.updatedByName}`}
                            </>
                        ) : (
                            "Never subscribed"
                        )}
                    </p>
                </div>
                <StateBadge module={module} />
            </div>

            {/* ---------- On / off + dates + notes ---------- */}
            <Controller
                control={control}
                name="enabled"
                render={({ field }) => (
                    <Switch checked={field.value} onChange={field.onChange} disabled={!canEdit} label="Enabled" description="Off = hidden for the company's users (data kept)" />
                )}
            />
            <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Starts on" htmlFor={`${module.key}-start`} hint="Empty = now" error={errors.startsAt?.message}>
                    <input id={`${module.key}-start`} type="date" disabled={!canEdit} {...register("startsAt")} className={cn(inputClass, "h-10")} />
                </Field>
                <Field label="Expires after" htmlFor={`${module.key}-end`} hint="Last day included; empty = no end" error={errors.expiresAt?.message}>
                    <input id={`${module.key}-end`} type="date" disabled={!canEdit} {...register("expiresAt")} className={cn(inputClass, "h-10")} />
                </Field>
            </div>
            <Field label="Notes" htmlFor={`${module.key}-notes`} error={errors.notes?.message}>
                <input id={`${module.key}-notes`} disabled={!canEdit} {...register("notes")} placeholder="Contract, invoice, trial…" className={cn(inputClass, "h-10")} />
            </Field>

            {/* ---------- Save ---------- */}
            {canEdit && (
                <div className="flex items-center justify-end gap-3">
                    {errors.root && <p role="alert" className="me-auto text-small font-medium text-danger">{errors.root.message}</p>}
                    {saved && (
                        <span className="inline-flex items-center gap-1 text-small font-medium text-success-ink">
                            <Check className="size-4" /> Saved
                        </span>
                    )}
                    <button type="submit" disabled={isSubmitting || !isDirty} className="inline-flex h-9 items-center gap-2 rounded-control bg-primary-600 px-4 font-medium text-white hover:bg-primary-700 disabled:opacity-60">
                        {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                        Save
                    </button>
                </div>
            )}
        </form>
    );
}
