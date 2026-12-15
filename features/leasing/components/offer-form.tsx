"use client";
/**
 * File: features/leasing/components/offer-form.tsx
 * Purpose: Draft / Edit Offer form (one form for both; edit only while DRAFT): the unit (of the enquiry's building, with
 *          its asking rent), monthly rent (QAR), payment frequency, post-dated cheques, deposit (recorded only), free months,
 *          start date + term in months, "valid until" (empty = the Leasing settings' default) and special terms.
 *          The end date is computed by the API (start + term − 1 day); overlaps are checked when the offer is submitted.
 */
import { useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Banknote, Loader2 } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import FormSection from "@/components/ui/form/form-section";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { createOffer, updateOffer } from "../actions";
import { emptyOffer, toOfferPayload, toOfferValues } from "../payload";
import { offerFormSchema, type OfferFormValues } from "../schema";
import { FREQUENCY_OPTIONS } from "../tones";
import type { LeasingFormOptions, Offer } from "../types";

type OfferFormProps = {
    enquiryId: string;
    buildingId: string;
    preferredUnitId?: string; // the first unit the prospect liked
    wantedFrom?: string;
    agentPartyId?: string; // the enquiry's agent (default of a new offer)
    options: LeasingFormOptions;
    offer?: Offer; // given → Edit mode (draft only)
    onCancel: () => void;
    onSaved: (result: { id: string; code: string }) => void;
};

export default function OfferForm({ enquiryId, buildingId, preferredUnitId, wantedFrom, agentPartyId, options, offer, onCancel, onSaved }: OfferFormProps) {
    const units = useMemo(() => options.units.filter((u) => u.buildingId === buildingId), [options.units, buildingId]);
    const preferred = units.find((u) => u.id === preferredUnitId);

    const {
        register,
        control,
        handleSubmit,
        setValue,
        getValues,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<OfferFormValues>({
        resolver: zodResolver(offerFormSchema),
        mode: "onTouched",
        defaultValues: offer ? toOfferValues(offer) : emptyOffer(options.defaults, preferred, wantedFrom, agentPartyId),
    });
    const unitId = useWatch({ control, name: "unitId" });
    const unit = units.find((u) => u.id === unitId);

    // A new unit with an asking rent fills an empty rent (the approver sees the difference anyway)
    const pickUnit = (id: string) => {
        const next = units.find((u) => u.id === id);
        if (next?.askingRent !== undefined && !getValues("monthlyRent")) setValue("monthlyRent", String(next.askingRent), { shouldValidate: true });
    };

    const onSubmit = async (values: OfferFormValues) => {
        const payload = toOfferPayload(enquiryId, values);
        if (offer) {
            const result = await updateOffer(offer.id, payload);
            if (!result.ok) return setError("root", { message: result.error });
            return onSaved({ id: offer.id, code: offer.code });
        }
        const result = await createOffer(payload);
        if (!result.ok) return setError("root", { message: result.error });
        onSaved(result.data);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex max-h-[calc(90vh-80px)] flex-col">
            <div className="flex-1 space-y-8 overflow-y-auto p-6">
                <FormSection icon={Banknote} title="Terms">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Unit" htmlFor="unitId" required error={errors.unitId?.message} hint={unit?.askingRent !== undefined ? `Asking rent ${formatMoney(unit.askingRent)} / month` : unit ? "No asking rent set" : undefined}>
                            <select id="unitId" {...register("unitId", { onChange: (e) => pickUnit(e.target.value) })} aria-invalid={!!errors.unitId} className={cn(inputClass, "h-10")}>
                                <option value="">Select a unit</option>
                                {units.map((u) => (
                                    <option key={u.id} value={u.id} disabled={!u.leasable}>
                                        {u.number} · {u.type}
                                        {u.leasable ? "" : " (not leasable)"}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field label="Monthly rent (QAR)" htmlFor="monthlyRent" required error={errors.monthlyRent?.message}>
                            <input id="monthlyRent" inputMode="decimal" {...register("monthlyRent")} aria-invalid={!!errors.monthlyRent} className={cn(inputClass, "h-10")} />
                        </Field>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-4">
                        <Field label="Paid" htmlFor="paymentFrequency" required>
                            <select id="paymentFrequency" {...register("paymentFrequency")} className={cn(inputClass, "h-10")}>
                                {FREQUENCY_OPTIONS.map((o) => (
                                    <option key={o.value} value={o.value}>
                                        {o.label}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field label="Cheques" htmlFor="chequeCount" required error={errors.chequeCount?.message} hint="Post-dated">
                            <input id="chequeCount" type="number" min={1} max={60} {...register("chequeCount", { valueAsNumber: true })} className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="Deposit (QAR)" htmlFor="depositAmount" error={errors.depositAmount?.message} hint="Recorded only">
                            <input id="depositAmount" inputMode="decimal" {...register("depositAmount")} className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="Free months" htmlFor="freeMonths" required error={errors.freeMonths?.message} hint="At the start">
                            <input id="freeMonths" type="number" min={0} max={12} {...register("freeMonths", { valueAsNumber: true })} className={cn(inputClass, "h-10")} />
                        </Field>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-3">
                        <Field label="Start date" htmlFor="startDate" required error={errors.startDate?.message}>
                            <input id="startDate" type="date" {...register("startDate")} className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="Term (months)" htmlFor="termMonths" required error={errors.termMonths?.message} hint="Ends the day before the same date N months later">
                            <input id="termMonths" type="number" min={1} max={120} {...register("termMonths", { valueAsNumber: true })} className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="Valid until" htmlFor="validUntil" error={errors.validUntil?.message} hint={`Empty = ${options.defaults.offerValidDays} days from today`}>
                            <input id="validUntil" type="date" {...register("validUntil")} className={cn(inputClass, "h-10")} />
                        </Field>
                    </div>
                    <Field label="Agent / broker" htmlFor="agentPartyId" hint="Gets a commission when the lease is activated">
                        <select id="agentPartyId" {...register("agentPartyId")} className={cn(inputClass, "h-10")}>
                            <option value="">— None —</option>
                            {options.parties.filter((p) => p.isAgent || p.id === (offer?.agentParty?.id ?? agentPartyId)).map((p) => (
                                <option key={p.id} value={p.id}>
                                    {p.code} · {p.name}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <Field label="Special terms" htmlFor="terms" error={errors.terms?.message}>
                        <textarea id="terms" rows={3} {...register("terms")} placeholder="e.g. includes one parking space, chiller paid by the landlord" className={cn(inputClass, "py-2")} />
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
                    {offer ? "Save Changes" : "Save draft"}
                </button>
            </div>
        </form>
    );
}
