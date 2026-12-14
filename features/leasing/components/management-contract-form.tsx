"use client";
/**
 * File: features/leasing/components/management-contract-form.tsx
 * Purpose: New owner management agreement (DRAFT, owner ↔ the FM company): the owner, the building, the coverage —
 *          "Whole building" or "Some levels / units" (the same choice as the DLP period form: a chosen level brings all
 *          its units, plus single units on other levels) —, dates, the fee (% of rent collected or fixed QAR per period),
 *          how often it is paid, the services, and the shared extras. The API refuses an agreement that overlaps another
 *          on the same units / the whole building (409).
 */
import { useMemo } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Building2, Check, Handshake, Loader2 } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import FormSection from "@/components/ui/form/form-section";
import { cn } from "@/lib/utils";
import { createContract } from "../actions";
import { emptyManagementContract, toManagementPayload } from "../payload";
import { managementContractFormSchema, type ManagementContractFormValues } from "../schema";
import { FEE_TYPE_LABEL, FREQUENCY_OPTIONS, SERVICE_OPTIONS } from "../tones";
import { FEE_TYPES, type LeasingFormOptions } from "../types";
import ContractExtras from "./contract-extras";

type ManagementContractFormProps = { options: LeasingFormOptions; onCancel: () => void; onSaved: (result: { id: string; code: string }) => void };

export default function ManagementContractForm({ options, onCancel, onSaved }: ManagementContractFormProps) {
    const {
        register,
        control,
        handleSubmit,
        setValue,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<ManagementContractFormValues>({ resolver: zodResolver(managementContractFormSchema), mode: "onTouched", defaultValues: emptyManagementContract(options.defaults) });
    const [buildingId, coverage, levelCodes, feeType] = useWatch({ control, name: ["buildingId", "coverage", "levelCodes", "feeType"] });

    // Levels of the building (from its units) and the units on levels not chosen
    const buildingUnits = useMemo(() => options.units.filter((u) => u.buildingId === buildingId), [options.units, buildingId]);
    const levels = useMemo(() => [...new Map(buildingUnits.map((u) => [u.levelCode, u.levelName])).entries()].map(([code, name]) => ({ code, name })), [buildingUnits]);
    const otherUnits = useMemo(() => buildingUnits.filter((u) => !levelCodes.includes(u.levelCode)), [buildingUnits, levelCodes]);

    const onSubmit = async (values: ManagementContractFormValues) => {
        const result = await createContract(toManagementPayload(values, options.units));
        if (!result.ok) return setError("root", { message: result.error });
        onSaved(result.data);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex max-h-[calc(90vh-80px)] flex-col">
            <div className="flex-1 space-y-8 overflow-y-auto p-6">
                {/* ---------- Owner + building + coverage ---------- */}
                <FormSection icon={Building2} title="Owner and property">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Owner" htmlFor="ownerPartyId" required error={errors.ownerPartyId?.message}>
                            <select id="ownerPartyId" {...register("ownerPartyId")} aria-invalid={!!errors.ownerPartyId} className={cn(inputClass, "h-10")}>
                                <option value="">Select the owner</option>
                                {options.parties.map((p) => (
                                    <option key={p.id} value={p.id}>
                                        {p.code} · {p.name}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field label="Building" htmlFor="buildingId" required error={errors.buildingId?.message}>
                            <select
                                id="buildingId"
                                {...register("buildingId", {
                                    onChange: () => {
                                        setValue("levelCodes", []);
                                        setValue("unitIds", []);
                                    },
                                })}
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
                    </div>

                    {/* Whole building or only some levels / units */}
                    <div role="radiogroup" aria-label="Coverage" className="grid gap-2 sm:grid-cols-2">
                        {(["whole", "some"] as const).map((c) => (
                            <button
                                key={c}
                                type="button"
                                role="radio"
                                aria-checked={coverage === c}
                                onClick={() => setValue("coverage", c, { shouldValidate: true })}
                                className={cn("rounded-control border px-4 py-3 text-start", coverage === c ? "border-primary-500 bg-primary-50" : "border-border bg-surface hover:bg-bg")}
                            >
                                <p className="font-medium text-ink">{c === "whole" ? "Whole building" : "Some levels / units"}</p>
                                <p className="text-caption text-ink-3">{c === "whole" ? "Every unit of the building" : "e.g. an owner of a few floors or apartments"}</p>
                            </button>
                        ))}
                    </div>

                    {coverage === "some" && buildingId && (
                        <div className="space-y-4">
                            {/* Levels as toggle chips (a level brings every unit on it) */}
                            <Controller
                                control={control}
                                name="levelCodes"
                                render={({ field }) => (
                                    <Field label="Levels" htmlFor="levels" hint="A chosen level brings all its units (as they are today)">
                                        <div id="levels" className="flex flex-wrap gap-2">
                                            {levels.map((l) => {
                                                const on = field.value.includes(l.code);
                                                return (
                                                    <button
                                                        key={l.code}
                                                        type="button"
                                                        aria-pressed={on}
                                                        onClick={() => field.onChange(on ? field.value.filter((x) => x !== l.code) : [...field.value, l.code])}
                                                        className={cn(
                                                            "inline-flex h-8 items-center gap-1 rounded-full border px-3 text-small font-medium",
                                                            on ? "border-primary-500 bg-primary-50 text-primary-700" : "border-border bg-surface text-ink-2 hover:border-primary-500"
                                                        )}
                                                    >
                                                        {on && <Check className="size-3.5" />}
                                                        {l.code} · {l.name}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </Field>
                                )}
                            />

                            {/* Single units on the other levels */}
                            <Controller
                                control={control}
                                name="unitIds"
                                render={({ field }) => (
                                    <Field label="Units" htmlFor="units" error={errors.unitIds?.message} hint="Only units on levels you didn't choose above">
                                        <div id="units" className="grid max-h-48 gap-1 overflow-y-auto rounded-control border border-border p-2 sm:grid-cols-3">
                                            {otherUnits.length === 0 && <p className="text-caption text-ink-3 sm:col-span-3">No other units</p>}
                                            {otherUnits.map((u) => (
                                                <label key={u.id} className="flex items-center gap-2 rounded-control px-2 py-1 text-small hover:bg-bg">
                                                    <input
                                                        type="checkbox"
                                                        checked={field.value.includes(u.id)}
                                                        onChange={(e) => field.onChange(e.target.checked ? [...field.value, u.id] : field.value.filter((x) => x !== u.id))}
                                                        className="size-4 accent-primary-600"
                                                    />
                                                    <span className="font-mono">{u.number}</span>
                                                    <span className="text-caption text-ink-3">{u.levelCode}</span>
                                                </label>
                                            ))}
                                        </div>
                                    </Field>
                                )}
                            />
                        </div>
                    )}
                </FormSection>

                {/* ---------- Term + fee + services ---------- */}
                <FormSection icon={Handshake} title="Term, fee and services">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Start date" htmlFor="startDate" required error={errors.startDate?.message}>
                            <input id="startDate" type="date" {...register("startDate")} className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="End date" htmlFor="endDate" required error={errors.endDate?.message} hint="Last day of the agreement">
                            <input id="endDate" type="date" {...register("endDate")} className={cn(inputClass, "h-10")} />
                        </Field>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-3">
                        <Field label="Fee type" htmlFor="feeType" required>
                            <select id="feeType" {...register("feeType")} className={cn(inputClass, "h-10")}>
                                {FEE_TYPES.map((t) => (
                                    <option key={t} value={t}>
                                        {FEE_TYPE_LABEL[t]}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field label={feeType === "PERCENT" ? "Fee (%)" : "Fee (QAR)"} htmlFor="feeValue" required error={errors.feeValue?.message}>
                            <input id="feeValue" inputMode="decimal" {...register("feeValue")} aria-invalid={!!errors.feeValue} className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="Paid" htmlFor="paymentFrequency" required>
                            <select id="paymentFrequency" {...register("paymentFrequency")} className={cn(inputClass, "h-10")}>
                                {FREQUENCY_OPTIONS.map((o) => (
                                    <option key={o.value} value={o.value}>
                                        {o.label}
                                    </option>
                                ))}
                            </select>
                        </Field>
                    </div>
                    <Controller
                        control={control}
                        name="services"
                        render={({ field }) => (
                            <Field label="Services" htmlFor="services" required error={errors.services?.message}>
                                <div id="services" className="flex flex-wrap gap-2">
                                    {SERVICE_OPTIONS.map((o) => {
                                        const on = field.value.includes(o.value);
                                        return (
                                            <button
                                                key={o.value}
                                                type="button"
                                                aria-pressed={on}
                                                onClick={() => field.onChange(on ? field.value.filter((x) => x !== o.value) : [...field.value, o.value])}
                                                className={cn(
                                                    "inline-flex h-8 items-center gap-1 rounded-full border px-3 text-small font-medium",
                                                    on ? "border-primary-500 bg-primary-50 text-primary-700" : "border-border bg-surface text-ink-2 hover:border-primary-500"
                                                )}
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
                    Create draft agreement
                </button>
            </div>
        </form>
    );
}
