"use client";
/**
 * File: features/leasing/components/lease-contract-form.tsx
 * Purpose: New tenant lease (DRAFT), two ways:
 *          - from an ACCEPTED offer (`offer` given): the unit, rent, cheques, deposit, free months and dates are the offer's
 *            (shown read-only); the form adds the landlord, the tenant (default = the enquiry's party), notice, renewal
 *            terms, registration and notes. The API makes the offer CONTRACTED and the enquiry WON in the same transaction.
 *          - typed in: the unit and all terms, and the tenant is a party OR "Existing tenant" = a current Master Tenant of
 *            the unit (a lease that already runs — IMS onboarding; the API makes the tenant party from the resident and,
 *            on activation, only sets the lease dates).
 *          Overlaps with other leases / offers are checked by the API under a lock (409 with the other contract's code).
 */
import { useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Banknote, Loader2, Users } from "lucide-react";
import FormattedDate from "@/components/ui/formatted-date";
import Field, { inputClass } from "@/components/ui/form/field";
import FormSection from "@/components/ui/form/form-section";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { createContract } from "../actions";
import { emptyLeaseContract, toLeaseContractPayload } from "../payload";
import { leaseContractFormSchema, type LeaseContractFormValues } from "../schema";
import { FREQUENCY_LABEL, FREQUENCY_OPTIONS } from "../tones";
import type { LeasingFormOptions, Offer } from "../types";
import ContractExtras from "./contract-extras";

type LeaseContractFormProps = {
    options: LeasingFormOptions;
    offer?: Offer; // given → from this accepted offer
    onCancel: () => void;
    onSaved: (result: { id: string; code: string }) => void;
};

export default function LeaseContractForm({ options, offer, onCancel, onSaved }: LeaseContractFormProps) {
    const {
        register,
        control,
        handleSubmit,
        setValue,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<LeaseContractFormValues>({
        resolver: zodResolver(leaseContractFormSchema(!!offer)),
        mode: "onTouched",
        defaultValues: emptyLeaseContract(options.defaults, offer),
    });
    const [tenantMode, unitId] = useWatch({ control, name: ["tenantMode", "unitId"] });

    // Current Master Tenants of the chosen unit ("Existing tenant")
    const tenantsOfUnit = useMemo(() => options.masterTenants.filter((t) => t.unitId === (offer?.unitId ?? unitId)), [options.masterTenants, offer, unitId]);
    const unitsByBuilding = useMemo(
        () => options.buildings.map((b) => ({ building: b, units: options.units.filter((u) => u.buildingId === b.id) })).filter((g) => g.units.length > 0),
        [options.buildings, options.units]
    );

    const onSubmit = async (values: LeaseContractFormValues) => {
        const result = await createContract(toLeaseContractPayload(values, offer?.id));
        if (!result.ok) return setError("root", { message: result.error });
        onSaved(result.data);
    };

    const partySelect = (name: "ownerPartyId" | "tenantPartyId", placeholder: string) => (
        <select id={name} {...register(name)} aria-invalid={!!errors[name]} className={cn(inputClass, "h-10")}>
            <option value="">{placeholder}</option>
            {options.parties.map((p) => (
                <option key={p.id} value={p.id}>
                    {p.code} · {p.name}
                </option>
            ))}
        </select>
    );

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex max-h-[calc(90vh-80px)] flex-col">
            <div className="flex-1 space-y-8 overflow-y-auto p-6">
                {/* ---------- Terms ---------- */}
                <FormSection icon={Banknote} title="Unit and terms">
                    {offer ? (
                        // From the offer: read-only summary (the API copies these)
                        <div className="rounded-control border border-border bg-bg/60 px-4 py-3 text-small text-ink-2">
                            <p className="font-medium text-ink">
                                {offer.code} · {offer.unitNumber}, {offer.buildingName}
                            </p>
                            <p>
                                {formatMoney(offer.monthlyRent)} / month · {FREQUENCY_LABEL[offer.paymentFrequency]} · {offer.chequeCount} cheque(s)
                                {offer.depositAmount !== undefined && ` · deposit ${formatMoney(offer.depositAmount)}`}
                                {offer.freeMonths > 0 && ` · ${offer.freeMonths} free month(s)`}
                            </p>
                            <p>
                                <FormattedDate value={offer.startDate} /> → <FormattedDate value={offer.endDate} />
                            </p>
                        </div>
                    ) : (
                        <>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <Field label="Unit" htmlFor="unitId" required error={errors.unitId?.message}>
                                    <select
                                        id="unitId"
                                        {...register("unitId", {
                                            onChange: (e) => {
                                                setValue("residentId", "");
                                                const unit = options.units.find((u) => u.id === e.target.value);
                                                if (unit?.askingRent !== undefined) setValue("monthlyRent", String(unit.askingRent));
                                            },
                                        })}
                                        aria-invalid={!!errors.unitId}
                                        className={cn(inputClass, "h-10")}
                                    >
                                        <option value="">Select a unit</option>
                                        {unitsByBuilding.map((g) => (
                                            <optgroup key={g.building.id} label={`${g.building.code} · ${g.building.name}`}>
                                                {g.units.map((u) => (
                                                    <option key={u.id} value={u.id}>
                                                        {u.number} · {u.type}
                                                    </option>
                                                ))}
                                            </optgroup>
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
                                <Field label="Cheques" htmlFor="chequeCount" required error={errors.chequeCount?.message}>
                                    <input id="chequeCount" type="number" min={1} max={60} {...register("chequeCount", { valueAsNumber: true })} className={cn(inputClass, "h-10")} />
                                </Field>
                                <Field label="Deposit (QAR)" htmlFor="depositAmount" error={errors.depositAmount?.message} hint={`Empty = ${options.defaults.defaultDepositMonths} month(s) of rent`}>
                                    <input id="depositAmount" inputMode="decimal" {...register("depositAmount")} className={cn(inputClass, "h-10")} />
                                </Field>
                                <Field label="Free months" htmlFor="freeMonths" error={errors.freeMonths?.message}>
                                    <input id="freeMonths" type="number" min={0} max={12} {...register("freeMonths", { valueAsNumber: true })} className={cn(inputClass, "h-10")} />
                                </Field>
                            </div>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <Field label="Start date" htmlFor="startDate" required error={errors.startDate?.message}>
                                    <input id="startDate" type="date" {...register("startDate")} className={cn(inputClass, "h-10")} />
                                </Field>
                                <Field label="End date" htmlFor="endDate" required error={errors.endDate?.message} hint="Last day of the lease">
                                    <input id="endDate" type="date" {...register("endDate")} className={cn(inputClass, "h-10")} />
                                </Field>
                            </div>
                        </>
                    )}
                </FormSection>

                {/* ---------- Parties ---------- */}
                <FormSection icon={Users} title="Parties">
                    <Field label="Owner / landlord" htmlFor="ownerPartyId" required error={errors.ownerPartyId?.message}>
                        {partySelect("ownerPartyId", "Select the owner / landlord")}
                    </Field>

                    {/* Tenant: a party, or the unit's current Master Tenant (typed-in leases) */}
                    {!offer && (
                        <div role="radiogroup" aria-label="Tenant" className="grid gap-2 sm:grid-cols-2">
                            {(["party", "resident"] as const).map((m) => (
                                <button
                                    key={m}
                                    type="button"
                                    role="radio"
                                    aria-checked={tenantMode === m}
                                    onClick={() => setValue("tenantMode", m, { shouldValidate: true })}
                                    className={cn("rounded-control border px-4 py-3 text-start", tenantMode === m ? "border-primary-500 bg-primary-50" : "border-border bg-surface hover:bg-bg")}
                                >
                                    <p className="font-medium text-ink">{m === "party" ? "New tenant (a party)" : "Existing tenant"}</p>
                                    <p className="text-caption text-ink-3">{m === "party" ? "Becomes the Master Tenant when the lease is activated" : "The unit's current Master Tenant — a lease that already runs"}</p>
                                </button>
                            ))}
                        </div>
                    )}
                    {tenantMode === "party" ? (
                        <Field label="Tenant" htmlFor="tenantPartyId" required error={errors.tenantPartyId?.message} hint={offer && !offer.enquiry.partyId ? "The enquiry has no party yet — pick or add one (Owners & Tenants)" : undefined}>
                            {partySelect("tenantPartyId", "Select the tenant")}
                        </Field>
                    ) : (
                        <Field
                            label="Current Master Tenant"
                            htmlFor="residentId"
                            required
                            error={errors.residentId?.message}
                            hint={unitId ? (tenantsOfUnit.length ? "Their lease dates are set when the lease is activated" : "This unit has no current Master Tenant") : "Choose the unit first"}
                        >
                            <select id="residentId" {...register("residentId")} aria-invalid={!!errors.residentId} className={cn(inputClass, "h-10")}>
                                <option value="">Select the Master Tenant</option>
                                {tenantsOfUnit.map((t) => (
                                    <option key={t.id} value={t.id}>
                                        {t.name}
                                        {t.leaseEnd ? ` (lease until ${t.leaseEnd})` : ""}
                                    </option>
                                ))}
                            </select>
                        </Field>
                    )}
                    <Field label="Agent / broker" htmlFor="agentPartyId" hint="Gets a commission on activation (Leasing settings) — change the terms on the contract page">
                        <select id="agentPartyId" {...register("agentPartyId")} className={cn(inputClass, "h-10")}>
                            <option value="">— None —</option>
                            {options.parties.filter((p) => p.isAgent || p.id === offer?.agentParty?.id).map((p) => (
                                <option key={p.id} value={p.id}>
                                    {p.code} · {p.name}
                                </option>
                            ))}
                        </select>
                    </Field>
                </FormSection>

                <ContractExtras register={register} errors={errors} />
            </div>

            {/* ---------- Footer ---------- */}
            <div className="flex items-center justify-end gap-2 border-t border-border bg-bg/60 px-6 py-4">
                {errors.root && <p role="alert" className="me-auto text-small font-medium text-danger">{errors.root.message}</p>}
                <button type="button" onClick={onCancel} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                    Cancel
                </button>
                <button type="submit" disabled={isSubmitting} className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60">
                    {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                    Create draft lease
                </button>
            </div>
        </form>
    );
}
