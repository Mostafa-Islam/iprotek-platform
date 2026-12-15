"use client";
/**
 * File: features/settings/components/leasing-settings-form.tsx
 * Purpose: Settings → Leasing (Leasing & Contracts module, Step 38): which offers need an approver (every offer / below
 *          the asking rent / none), four-eyes, the defaults of new offers and contracts (term, notice, deposit months,
 *          cheques, offer validity) and "registration number required to activate"; the agents' commission defaults (Step 40). Opens read-only; "Edit" → Save /
 *          Cancel. Without "settings.edit" there is no Edit button. Defaults = Qatar practice, to confirm with the customer.
 */
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, FileSignature, Handshake, Info, Loader2, Pencil, ShieldCheck } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import Switch from "@/components/ui/form/switch";
import SectionCard from "@/components/ui/section-card";
import { cn } from "@/lib/utils";
import { saveSetting } from "../actions";
import { leasingSettingsSchema, type LeasingSettings } from "../schema";
import type { SettingResult } from "../types";
import LastSaved from "./last-saved";

const APPROVAL = [
    { value: "ALWAYS", label: "Every offer", hint: "An approver checks every offer before it goes to the prospect" },
    { value: "BELOW_ASKING", label: "Only below the asking rent", hint: "Offers under the unit's asking rent, with free months, or for a unit without an asking rent" },
    { value: "NEVER", label: "No approval", hint: "A submitted offer is approved at once" },
] as const;

// The number fields of the defaults card
const NUMBERS: { name: "defaultTermMonths" | "defaultNoticeMonths" | "defaultDepositMonths" | "defaultChequeCount" | "offerValidDays"; label: string; hint: string; step?: number }[] = [
    { name: "defaultTermMonths", label: "Lease term (months)", hint: "Usually 12" },
    { name: "defaultNoticeMonths", label: "Notice period (months)", hint: "Before the end / renewal" },
    { name: "defaultDepositMonths", label: "Security deposit (months of rent)", hint: "The agreed amount on new leases", step: 0.5 },
    { name: "defaultChequeCount", label: "Post-dated cheques", hint: "Per lease" },
    { name: "offerValidDays", label: "Offer valid for (days)", hint: "Default “valid until”" },
];

export default function LeasingSettingsForm({ initial, canEdit }: { initial: SettingResult<LeasingSettings>; canEdit: boolean }) {
    const [saved, setSaved] = useState<SettingResult<LeasingSettings>>(initial);
    const [editing, setEditing] = useState(false);
    const [message, setMessage] = useState<string | null>(null);

    const {
        control,
        register,
        handleSubmit,
        reset,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<LeasingSettings>({ resolver: zodResolver(leasingSettingsSchema), mode: "onChange", defaultValues: initial.value });

    // Cancel: back to the saved values, read-only again
    const cancel = () => {
        reset(saved.value);
        setEditing(false);
    };

    // Save the whole value, then back to read-only
    const onSubmit = async (values: LeasingSettings) => {
        setMessage(null);
        const result = await saveSetting("leasing", values);
        if (!result.ok) return setError("root", { message: result.error });
        setSaved(result.data);
        reset(result.data.value);
        setEditing(false);
        setMessage("Settings saved");
    };

    const readOnly = !editing;

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {/* ---------- Top bar: hint + Edit / Save ---------- */}
            <div className="flex flex-wrap items-center gap-3">
                <p className="me-auto flex items-start gap-2 text-small text-ink-2">
                    <Info className="mt-0.5 size-4 shrink-0 text-primary-600" />
                    Changes apply to offers and contracts made from now on.
                </p>
                {message && !editing && (
                    <p role="status" className="flex items-center gap-1.5 text-small font-medium text-success-ink">
                        <CheckCircle2 className="size-4" />
                        {message}
                    </p>
                )}
                {canEdit &&
                    (editing ? (
                        <>
                            <button key="cancel" type="button" onClick={cancel} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                                Cancel
                            </button>
                            <button key="save" type="submit" disabled={isSubmitting} className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60">
                                {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                                Save Changes
                            </button>
                        </>
                    ) : (
                        <button
                            key="edit"
                            type="button"
                            onClick={() => {
                                setMessage(null);
                                setEditing(true);
                            }}
                            className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700"
                        >
                            <Pencil className="size-4" />
                            Edit
                        </button>
                    ))}
            </div>

            {/* API error */}
            {errors.root && <p role="alert" className="rounded-control border border-danger-line bg-danger-soft px-4 py-3 text-small font-medium text-danger-ink">{errors.root.message}</p>}

            <div className="grid gap-6 xl:grid-cols-2">
                {/* ---------- Approval ---------- */}
                <SectionCard icon={ShieldCheck} title="Offer approval" description="Approvers = roles with Leasing “Approve”">
                    <div className="space-y-5">
                        <Controller
                            control={control}
                            name="offerApproval"
                            render={({ field }) => (
                                <div role="radiogroup" aria-label="Which offers need approval" className="space-y-2">
                                    {APPROVAL.map((a) => (
                                        <label key={a.value} className={cn("flex cursor-pointer items-start gap-3 rounded-control border p-3", field.value === a.value ? "border-primary-600 bg-primary-50" : "border-border", readOnly && "cursor-default")}>
                                            <input type="radio" name="offerApproval" value={a.value} checked={field.value === a.value} disabled={readOnly} onChange={() => field.onChange(a.value)} className="mt-1" />
                                            <span>
                                                <span className="block font-medium text-ink">{a.label}</span>
                                                <span className="block text-caption text-ink-3">{a.hint}</span>
                                            </span>
                                        </label>
                                    ))}
                                </div>
                            )}
                        />
                        <Controller
                            control={control}
                            name="fourEyes"
                            render={({ field }) => <Switch checked={field.value} onChange={field.onChange} label="Four-eyes" description="The person who submitted an offer can't approve it" disabled={readOnly} />}
                        />
                        <Controller
                            control={control}
                            name="requireRegistrationToActivate"
                            render={({ field }) => (
                                <Switch
                                    checked={field.value}
                                    onChange={field.onChange}
                                    label="Registration required to activate"
                                    description="A lease becomes active only with its Ministry of Municipality registration number and date (otherwise a warning)"
                                    disabled={readOnly}
                                />
                            )}
                        />
                    </div>
                </SectionCard>

                {/* ---------- Defaults ---------- */}
                <SectionCard icon={FileSignature} title="Defaults for new offers and contracts" description="The office can change them on each offer / contract">
                    <div className="grid gap-4 sm:grid-cols-2">
                        {NUMBERS.map((n) => (
                            <Field key={n.name} label={n.label} htmlFor={n.name} error={errors[n.name]?.message} hint={n.hint}>
                                <input id={n.name} type="number" step={n.step ?? 1} disabled={readOnly} {...register(n.name, { valueAsNumber: true })} className={cn(inputClass, "h-9")} />
                            </Field>
                        ))}
                    </div>
                </SectionCard>

                {/* ---------- Agents' commission (Step 40) ---------- */}
                <SectionCard icon={Handshake} title="Agent commission" description="Defaults of a lease that names an agent — can change until it is activated" className="xl:col-span-2">
                    <div className="space-y-5">
                        <div className="grid gap-4 sm:grid-cols-3">
                            <Field label="Commission" htmlFor="commissionBasis">
                                <select id="commissionBasis" disabled={readOnly} {...register("commissionBasis")} className={cn(inputClass, "h-9")}>
                                    <option value="MONTHS_OF_RENT">Months of rent</option>
                                    <option value="PERCENT_OF_ANNUAL_RENT">% of the annual rent</option>
                                </select>
                            </Field>
                            <Field label="Months or %" htmlFor="commissionValue" error={errors.commissionValue?.message} hint="0.5 = half a month of rent">
                                <input id="commissionValue" type="number" step="0.01" min={0} disabled={readOnly} {...register("commissionValue", { valueAsNumber: true })} className={cn(inputClass, "h-9")} />
                            </Field>
                            <Field label="Paid by" htmlFor="commissionPayer" hint="Owner = billed on their next invoice">
                                <select id="commissionPayer" disabled={readOnly} {...register("commissionPayer")} className={cn(inputClass, "h-9")}>
                                    <option value="TENANT">Tenant</option>
                                    <option value="OWNER">Owner</option>
                                    <option value="COMPANY">Our company</option>
                                </select>
                            </Field>
                        </div>
                        <Controller
                            control={control}
                            name="commissionOnRenewal"
                            render={({ field }) => <Switch checked={field.value} onChange={field.onChange} label="Renewals make a commission too" description="Otherwise only new leases do" disabled={readOnly} />}
                        />
                        <Controller
                            control={control}
                            name="commissionFourEyes"
                            render={({ field }) => <Switch checked={field.value} onChange={field.onChange} label="Four-eyes on commissions" description="The person who activated the lease can't approve its commission" disabled={readOnly} />}
                        />
                    </div>
                </SectionCard>
            </div>

            <LastSaved updatedAt={saved.updatedAt} updatedByName={saved.updatedByName} />
        </form>
    );
}
