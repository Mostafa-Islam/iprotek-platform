"use client";
/**
 * File: features/leasing/components/contract-edit-form.tsx
 * Purpose: Edit a contract. DRAFT: its terms (dates, rent / fee, payment, deposit, free months, services, notice) +
 *          registration and notes. SIGNED / ACTIVE: the terms are frozen (the rent schedule relies on them — renew to change
 *          them), so only the registration number / date, renewal terms and notes. Parties, unit(s) and the building stay.
 */
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Loader2, Lock } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import { cn } from "@/lib/utils";
import { updateContract } from "../actions";
import { toContractEditValues, toContractUpdatePayload } from "../payload";
import { contractEditFormSchema, type ContractEditFormValues } from "../schema";
import { FEE_TYPE_LABEL, FREQUENCY_OPTIONS, SERVICE_OPTIONS } from "../tones";
import { FEE_TYPES, type ContractDetail } from "../types";

export default function ContractEditForm({ contract, onClose }: { contract: ContractDetail; onClose: () => void }) {
    const draft = contract.status === "DRAFT";
    const lease = contract.kind === "TENANT_LEASE";
    const {
        register,
        control,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<ContractEditFormValues>({ resolver: zodResolver(contractEditFormSchema(contract.kind, draft)), defaultValues: toContractEditValues(contract) });

    const onSubmit = async (v: ContractEditFormValues) => {
        const result = await updateContract(contract.id, toContractUpdatePayload(v, contract.kind, draft));
        if (!result.ok) return setError("root", { message: result.error });
        onClose();
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex max-h-[calc(90vh-80px)] flex-col">
            <div className="flex-1 space-y-5 overflow-y-auto p-6">
                {draft ? (
                    <>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field label="Start date" htmlFor="startDate" required error={errors.startDate?.message}>
                                <input id="startDate" type="date" {...register("startDate")} className={cn(inputClass, "h-10")} />
                            </Field>
                            <Field label="End date" htmlFor="endDate" required error={errors.endDate?.message}>
                                <input id="endDate" type="date" {...register("endDate")} className={cn(inputClass, "h-10")} />
                            </Field>
                        </div>
                        {lease ? (
                            <div className="grid gap-4 sm:grid-cols-4">
                                <Field label="Rent (QAR / month)" htmlFor="monthlyRent" required error={errors.monthlyRent?.message}>
                                    <input id="monthlyRent" inputMode="decimal" {...register("monthlyRent")} className={cn(inputClass, "h-10")} />
                                </Field>
                                <Field label="Cheques" htmlFor="chequeCount" error={errors.chequeCount?.message}>
                                    <input id="chequeCount" type="number" min={1} max={60} {...register("chequeCount", { valueAsNumber: true })} className={cn(inputClass, "h-10")} />
                                </Field>
                                <Field label="Deposit (QAR)" htmlFor="depositAmount" error={errors.depositAmount?.message}>
                                    <input id="depositAmount" inputMode="decimal" {...register("depositAmount")} className={cn(inputClass, "h-10")} />
                                </Field>
                                <Field label="Free months" htmlFor="freeMonths" error={errors.freeMonths?.message}>
                                    <input id="freeMonths" type="number" min={0} max={12} {...register("freeMonths", { valueAsNumber: true })} className={cn(inputClass, "h-10")} />
                                </Field>
                            </div>
                        ) : (
                            <>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <Field label="Fee type" htmlFor="feeType">
                                        <select id="feeType" {...register("feeType")} className={cn(inputClass, "h-10")}>
                                            {FEE_TYPES.map((t) => (
                                                <option key={t} value={t}>
                                                    {FEE_TYPE_LABEL[t]}
                                                </option>
                                            ))}
                                        </select>
                                    </Field>
                                    <Field label="Fee" htmlFor="feeValue" required error={errors.feeValue?.message}>
                                        <input id="feeValue" inputMode="decimal" {...register("feeValue")} className={cn(inputClass, "h-10")} />
                                    </Field>
                                </div>
                                <Controller
                                    control={control}
                                    name="services"
                                    render={({ field }) => (
                                        <Field label="Services" htmlFor="services" error={errors.services?.message}>
                                            <div id="services" className="flex flex-wrap gap-2">
                                                {SERVICE_OPTIONS.map((o) => {
                                                    const on = field.value.includes(o.value);
                                                    return (
                                                        <button
                                                            key={o.value}
                                                            type="button"
                                                            aria-pressed={on}
                                                            onClick={() => field.onChange(on ? field.value.filter((x) => x !== o.value) : [...field.value, o.value])}
                                                            className={cn("inline-flex h-8 items-center gap-1 rounded-full border px-3 text-small font-medium", on ? "border-primary-500 bg-primary-50 text-primary-700" : "border-border bg-surface text-ink-2")}
                                                        >
                                                            {on && <Check className="size-3.5" />}
                                                            {o.label}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </Field>
                                    )}
                                />
                            </>
                        )}
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field label="Paid" htmlFor="paymentFrequency">
                                <select id="paymentFrequency" {...register("paymentFrequency")} className={cn(inputClass, "h-10")}>
                                    {FREQUENCY_OPTIONS.map((o) => (
                                        <option key={o.value} value={o.value}>
                                            {o.label}
                                        </option>
                                    ))}
                                </select>
                            </Field>
                            <Field label="Notice (months)" htmlFor="noticeMonths" error={errors.noticeMonths?.message}>
                                <input id="noticeMonths" type="number" min={0} max={12} {...register("noticeMonths", { valueAsNumber: true })} className={cn(inputClass, "h-10")} />
                            </Field>
                        </div>
                        <Field label="Special terms" htmlFor="terms" error={errors.terms?.message}>
                            <textarea id="terms" rows={2} {...register("terms")} className={cn(inputClass, "py-2")} />
                        </Field>
                    </>
                ) : (
                    <p className="flex items-start gap-2 rounded-control border border-border bg-bg px-3 py-2 text-small text-ink-2">
                        <Lock className="mt-0.5 size-4 shrink-0" />
                        The terms are frozen once signed — renew the contract to change them. You can still add the registration and notes.
                    </p>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Registration no." htmlFor="registrationNumber" error={errors.registrationNumber?.message} hint="Ministry of Municipality">
                        <input id="registrationNumber" {...register("registrationNumber")} className={cn(inputClass, "h-10")} />
                    </Field>
                    <Field label="Registered on" htmlFor="registrationDate" error={errors.registrationDate?.message}>
                        <input id="registrationDate" type="date" {...register("registrationDate")} className={cn(inputClass, "h-10")} />
                    </Field>
                </div>
                <Field label="Renewal terms" htmlFor="renewalTerms" error={errors.renewalTerms?.message}>
                    <textarea id="renewalTerms" rows={2} {...register("renewalTerms")} className={cn(inputClass, "py-2")} />
                </Field>
                <Field label="Office notes" htmlFor="notes" error={errors.notes?.message}>
                    <textarea id="notes" rows={2} {...register("notes")} className={cn(inputClass, "py-2")} />
                </Field>
            </div>

            {/* ---------- Footer ---------- */}
            <div className="flex items-center justify-end gap-2 border-t border-border bg-bg/60 px-6 py-4">
                {errors.root && <p role="alert" className="me-auto text-small font-medium text-danger">{errors.root.message}</p>}
                <button type="button" onClick={onClose} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                    Cancel
                </button>
                <button type="submit" disabled={isSubmitting} className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60">
                    {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                    Save Changes
                </button>
            </div>
        </form>
    );
}
