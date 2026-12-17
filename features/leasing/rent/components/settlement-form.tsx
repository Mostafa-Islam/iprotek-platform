"use client";
/**
 * File: features/leasing/rent/components/settlement-form.tsx
 * Purpose: "Settle deposit" after the lease ended (Step 39, rent.edit): the deductions (kind, amount, reason, optional work
 *          order code) and what is left to refund. "Unpaid rent" also pays the tenant's oldest installments when the refund is
 *          paid out. The request waits for an approver (rent.approve); the API checks the amounts again (400).
 */
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { requestSettlement } from "../actions";
import { settlementFormSchema, type SettlementFormValues } from "../schema";
import { DEDUCTION_LABEL } from "../tones";
import { DEDUCTION_KINDS, type DepositClaim } from "../types";
import { FormFooter, SMALL_BUTTON } from "./step-dialog";

type SettlementFormProps = { depositId: string; held: number; rentOwed: number; claims: DepositClaim[]; onClose: () => void };

export default function SettlementForm({ depositId, held, rentOwed, claims, onClose }: SettlementFormProps) {
    const {
        control,
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<SettlementFormValues>({
        resolver: zodResolver(settlementFormSchema),
        // Rent still owed → offered as the first deduction (at most what is held); then the damages sent from the move-out form
        defaultValues: {
            deductions: [
                ...(rentOwed > 0 ? [{ kind: "UNPAID_RENT" as const, amount: Math.min(rentOwed, held), reason: "Rent not paid at the end of the lease", workOrderCode: "", claimId: "" }] : []),
                ...claims.map((c) => ({ kind: "DAMAGE" as const, amount: c.amount, reason: c.reason, workOrderCode: "", claimId: c.id })),
            ],
            notes: "",
        },
    });
    const { fields, append, remove } = useFieldArray({ control, name: "deductions" });
    const deductions = useWatch({ control, name: "deductions" });
    const deducted = deductions.reduce((a, d) => a + Math.round((d.amount || 0) * 100), 0) / 100;
    const refund = Math.round((held - deducted) * 100) / 100;

    const onSubmit = async (v: SettlementFormValues) => {
        const result = await requestSettlement(depositId, { deductions: v.deductions.map((d) => ({ ...d, workOrderCode: d.workOrderCode || null, claimId: d.claimId || null })), notes: v.notes || null });
        if (!result.ok) return setError("root", { message: result.error });
        onClose();
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex min-h-0 flex-col">
            <div className="space-y-4 overflow-y-auto p-6">
                {rentOwed > 0 && <p className="rounded-control border border-warning-line bg-warning-soft px-4 py-3 text-small text-warning-ink">The tenant still owes {formatMoney(rentOwed)} of rent.</p>}

                {claims.length > 0 && <p className="text-small text-ink-2">{claims.length} damage(s) from the move-out form {[...new Set(claims.map((c) => c.sourceCode))].join(", ")} are filled in — change or remove them if needed.</p>}

                {/* ---------- Deductions ---------- */}
                <div className="space-y-3">
                    {fields.map((f, n) => {
                        const err = errors.deductions?.[n];
                        return (
                            <div key={f.id} className="grid gap-3 rounded-control border border-border p-3 sm:grid-cols-[9rem_8rem_1fr_8rem_auto]">
                                <select aria-label="Kind of deduction" {...register(`deductions.${n}.kind`)} className={cn(inputClass, "h-9")}>
                                    {DEDUCTION_KINDS.map((k) => (
                                        <option key={k} value={k}>
                                            {DEDUCTION_LABEL[k]}
                                        </option>
                                    ))}
                                </select>
                                <input type="number" step="0.01" placeholder="QAR" aria-label="Amount" aria-invalid={!!err?.amount} {...register(`deductions.${n}.amount`, { valueAsNumber: true })} className={cn(inputClass, "h-9")} />
                                <input placeholder="What it is for" aria-label="Reason" aria-invalid={!!err?.reason} {...register(`deductions.${n}.reason`)} className={cn(inputClass, "h-9")} />
                                <input placeholder="WO code" aria-label="Work order code (optional)" {...register(`deductions.${n}.workOrderCode`)} className={cn(inputClass, "h-9")} />
                                <button type="button" onClick={() => remove(n)} aria-label="Remove deduction" className="rounded-control p-2 text-ink-3 hover:bg-bg">
                                    <Trash2 className="size-4" />
                                </button>
                                {(err?.amount || err?.reason) && <p className="text-caption text-danger-ink sm:col-span-5">{err.amount?.message ?? err.reason?.message}</p>}
                            </div>
                        );
                    })}
                    <button type="button" onClick={() => append({ kind: "DAMAGE", amount: NaN, reason: "", workOrderCode: "", claimId: "" })} className={SMALL_BUTTON}>
                        <Plus className="size-4" />
                        Add deduction
                    </button>
                </div>

                {/* ---------- Result ---------- */}
                <dl className="grid grid-cols-3 gap-3 rounded-control bg-bg px-4 py-3 text-small">
                    {[
                        { label: "Held", value: held },
                        { label: "Deductions", value: deducted },
                        { label: "To refund", value: refund },
                    ].map((x) => (
                        <div key={x.label}>
                            <dt className="text-caption text-ink-3">{x.label}</dt>
                            <dd className={cn("font-semibold", x.value < 0 ? "text-danger" : "text-ink")}>{formatMoney(x.value)}</dd>
                        </div>
                    ))}
                </dl>
                <Field label="Notes" htmlFor="notes" error={errors.notes?.message}>
                    <textarea id="notes" rows={2} {...register("notes")} className={cn(inputClass, "py-2")} />
                </Field>
            </div>
            <FormFooter error={errors.root?.message} pending={isSubmitting} label="Send for approval" onClose={onClose} />
        </form>
    );
}
