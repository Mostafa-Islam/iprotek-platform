"use client";
/**
 * File: features/leasing/components/enquiry-form.tsx
 * Purpose: Add / Edit Enquiry form (one form for both): the building and the units the prospect likes (real units of that
 *          building), the prospect (an existing party fills name / phone / email), budget, wanted from, source (+ agent),
 *          the leasing officer and notes. The API checks the building scope, the units and the phone again.
 */
import { useMemo } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Building2, Loader2, UserRound } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import FormSection from "@/components/ui/form/form-section";
import { splitPhone } from "@/config/qatar";
import { cn } from "@/lib/utils";
import { createEnquiry, updateEnquiry } from "../actions";
import { EMPTY_ENQUIRY, toEnquiryPayload, toEnquiryValues } from "../payload";
import { enquiryFormSchema, type EnquiryFormValues } from "../schema";
import { SOURCE_OPTIONS } from "../tones";
import type { Enquiry, LeasingFormOptions } from "../types";
import PhoneInput from "./phone-input";

type EnquiryFormProps = {
    options: LeasingFormOptions;
    enquiry?: Enquiry; // given → Edit mode
    onCancel: () => void;
    onSaved: (message: string) => void;
};

export default function EnquiryForm({ options, enquiry, onCancel, onSaved }: EnquiryFormProps) {
    const {
        register,
        control,
        handleSubmit,
        setValue,
        getValues,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<EnquiryFormValues>({
        resolver: zodResolver(enquiryFormSchema),
        mode: "onTouched",
        defaultValues: enquiry ? toEnquiryValues(enquiry) : { ...EMPTY_ENQUIRY, buildingId: options.buildings.length === 1 ? options.buildings[0].id : "" },
    });
    const buildingId = useWatch({ control, name: "buildingId" });
    const source = useWatch({ control, name: "source" });
    const partyId = useWatch({ control, name: "partyId" });

    // Units of the chosen building (only real units are in the form options)
    const units = useMemo(() => options.units.filter((u) => u.buildingId === buildingId), [options.units, buildingId]);

    // An existing party fills the prospect's details (only empty fields)
    const pickParty = (partyId: string) => {
        setValue("partyId", partyId);
        const party = options.parties.find((p) => p.id === partyId);
        if (!party) return;
        if (!getValues("prospectName")) setValue("prospectName", party.name, { shouldValidate: true });
        if (!getValues("phone")) {
            const phone = splitPhone(party.phone);
            setValue("phoneCode", phone.phoneCode);
            setValue("phone", phone.phone, { shouldValidate: true });
        }
        if (!getValues("prospectEmail") && party.email) setValue("prospectEmail", party.email);
    };

    const onSubmit = async (values: EnquiryFormValues) => {
        const payload = toEnquiryPayload(values);
        if (enquiry) {
            const result = await updateEnquiry(enquiry.id, payload);
            if (!result.ok) return setError("root", { message: result.error });
            return onSaved(`${enquiry.code} saved`);
        }
        const result = await createEnquiry(payload);
        if (!result.ok) return setError("root", { message: result.error });
        onSaved(`${result.data.code} added`);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex max-h-[calc(90vh-80px)] flex-col">
            <div className="flex-1 space-y-8 overflow-y-auto p-6">
                {/* ---------- What they look for ---------- */}
                <FormSection icon={Building2} title="What they are looking for">
                    <div className="grid gap-4 sm:grid-cols-3">
                        <Field label="Building" htmlFor="buildingId" required error={errors.buildingId?.message}>
                            <select
                                id="buildingId"
                                {...register("buildingId", { onChange: () => setValue("unitIds", []) })}
                                aria-invalid={!!errors.buildingId}
                                className={cn(inputClass, "h-10")}
                            >
                                <option value="">Select a building</option>
                                {options.buildings.map((b) => (
                                    <option key={b.id} value={b.id}>
                                        {b.code} · {b.name}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field label="Budget (QAR / month)" htmlFor="budgetMonthly" error={errors.budgetMonthly?.message}>
                            <input id="budgetMonthly" inputMode="decimal" {...register("budgetMonthly")} placeholder="e.g. 9000" className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="Wanted from" htmlFor="wantedFrom" error={errors.wantedFrom?.message}>
                            <input id="wantedFrom" type="date" {...register("wantedFrom")} className={cn(inputClass, "h-10")} />
                        </Field>
                    </div>

                    {/* Units of the building as toggle chips */}
                    <Field label="Units they like" htmlFor="unitIds" error={errors.unitIds?.message} hint={buildingId ? "Optional — tick the units they asked about" : "Choose the building first"}>
                        <Controller
                            control={control}
                            name="unitIds"
                            render={({ field }) => (
                                <div id="unitIds" className="flex max-h-40 flex-wrap gap-2 overflow-y-auto">
                                    {units.map((u) => {
                                        const on = field.value.includes(u.id);
                                        return (
                                            <button
                                                key={u.id}
                                                type="button"
                                                aria-pressed={on}
                                                onClick={() => field.onChange(on ? field.value.filter((id) => id !== u.id) : [...field.value, u.id])}
                                                className={cn(
                                                    "rounded-full border px-3 py-1 text-small",
                                                    on ? "border-primary-600 bg-primary-50 text-primary-700" : "border-border bg-surface text-ink-2 hover:bg-bg",
                                                    !u.leasable && "opacity-70"
                                                )}
                                                title={u.leasable ? undefined : "Not marked as leasable"}
                                            >
                                                {u.number}
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        />
                    </Field>
                    <Field label="Unit type" htmlFor="unitType" error={errors.unitType?.message} className="sm:w-1/3">
                        <input id="unitType" {...register("unitType")} placeholder="e.g. 2-bedroom apartment" className={cn(inputClass, "h-10")} />
                    </Field>
                </FormSection>

                {/* ---------- Prospect ---------- */}
                <FormSection icon={UserRound} title="Prospect">
                    <Field label="Existing party" htmlFor="partyId" hint="Optional — a person or company already on file fills the details">
                        <select id="partyId" value={partyId} onChange={(e) => pickParty(e.target.value)} className={cn(inputClass, "h-10")}>
                            <option value="">— New prospect —</option>
                            {options.parties.map((p) => (
                                <option key={p.id} value={p.id}>
                                    {p.code} · {p.name}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <div className="grid gap-4 sm:grid-cols-3">
                        <Field label="Name" htmlFor="prospectName" required error={errors.prospectName?.message}>
                            <input id="prospectName" {...register("prospectName")} aria-invalid={!!errors.prospectName} className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="Phone" htmlFor="phone" required error={errors.phone?.message}>
                            <PhoneInput id="phone" code={register("phoneCode")} number={register("phone")} invalid={!!errors.phone} />
                        </Field>
                        <Field label="Email" htmlFor="prospectEmail" error={errors.prospectEmail?.message}>
                            <input id="prospectEmail" type="email" {...register("prospectEmail")} className={cn(inputClass, "h-10")} />
                        </Field>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-3">
                        <Field label="Source" htmlFor="source" required>
                            <select id="source" {...register("source")} className={cn(inputClass, "h-10")}>
                                {SOURCE_OPTIONS.map((o) => (
                                    <option key={o.value} value={o.value}>
                                        {o.label}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field label="Agent / broker" htmlFor="agentPartyId" hint="Parties marked as agent — needed for a commission">
                            <select id="agentPartyId" {...register("agentPartyId")} className={cn(inputClass, "h-10")}>
                                <option value="">— None —</option>
                                {options.parties.filter((p) => p.isAgent || p.id === enquiry?.agentPartyId).map((p) => (
                                    <option key={p.id} value={p.id}>
                                        {p.code} · {p.name}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field label="Or the agent's name" htmlFor="agentName" required={source === "AGENT"} error={errors.agentName?.message}>
                            <input id="agentName" {...register("agentName")} aria-invalid={!!errors.agentName} className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="Leasing officer" htmlFor="assignedToId">
                            <select id="assignedToId" {...register("assignedToId")} className={cn(inputClass, "h-10")}>
                                <option value="">— Not assigned —</option>
                                {options.officers.map((o) => (
                                    <option key={o.id} value={o.id}>
                                        {o.name}
                                    </option>
                                ))}
                            </select>
                        </Field>
                    </div>
                    <Field label="Notes" htmlFor="notes" error={errors.notes?.message}>
                        <textarea id="notes" rows={3} {...register("notes")} className={cn(inputClass, "py-2")} />
                    </Field>
                </FormSection>
            </div>

            {/* ---------- Footer ---------- */}
            <div className="flex items-center justify-end gap-2 border-t border-border bg-bg/60 px-6 py-4">
                {errors.root && <p role="alert" className="me-auto text-small font-medium text-danger">{errors.root.message}</p>}
                <button type="button" onClick={onCancel} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                    Cancel
                </button>
                <button type="submit" disabled={isSubmitting} className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60">
                    {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                    {enquiry ? "Save Changes" : "Add Enquiry"}
                </button>
            </div>
        </form>
    );
}
