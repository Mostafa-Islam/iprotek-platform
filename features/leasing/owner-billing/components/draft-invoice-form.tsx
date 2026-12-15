"use client";
/**
 * File: features/leasing/owner-billing/components/draft-invoice-form.tsx
 * Purpose: The hand-typed part of a draft owner invoice (Step 40): extra works (description, amount, optional reference such as
 *          WO-000123) and notes. The fee and commission lines are automatic. Saving also reads the rent again.
 */
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import { cn } from "@/lib/utils";
import { FormFooter, SMALL_BUTTON } from "../../rent/components/step-dialog";
import { updateInvoice } from "../actions";
import { draftInvoiceFormSchema, type DraftInvoiceFormValues } from "../schema";
import type { OwnerInvoiceDetail } from "../types";

export default function DraftInvoiceForm({ invoice, onClose }: { invoice: OwnerInvoiceDetail; onClose: () => void }) {
    const {
        register,
        control,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<DraftInvoiceFormValues>({
        resolver: zodResolver(draftInvoiceFormSchema),
        mode: "onTouched",
        defaultValues: { extraWorks: invoice.lines.filter((l) => l.kind === "EXTRA_WORK").map((l) => ({ description: l.description, amount: l.amount, reference: l.reference ?? "" })), notes: invoice.notes ?? "" },
    });
    const { fields, append, remove } = useFieldArray({ control, name: "extraWorks" });

    const onSubmit = async (v: DraftInvoiceFormValues) => {
        const result = await updateInvoice(invoice.id, { extraWorks: v.extraWorks.map((x) => ({ ...x, reference: x.reference || null })), notes: v.notes || null });
        if (!result.ok) return setError("root", { message: result.error });
        onClose();
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex min-h-0 flex-col">
            <div className="space-y-4 overflow-y-auto p-6">
                {fields.length === 0 && <p className="text-small text-ink-3">No extra works on this invoice.</p>}
                {fields.map((f, n) => {
                    const error = errors.extraWorks?.[n];
                    return (
                        <div key={f.id} className="grid items-start gap-3 sm:grid-cols-[1fr_8rem_8rem_auto]">
                            <Field label="Description" htmlFor={`extraWorks.${n}.description`} required error={error?.description?.message}>
                                <input id={`extraWorks.${n}.description`} {...register(`extraWorks.${n}.description`)} className={cn(inputClass, "h-10")} />
                            </Field>
                            <Field label="Amount (QAR)" htmlFor={`extraWorks.${n}.amount`} required error={error?.amount?.message}>
                                <input id={`extraWorks.${n}.amount`} type="number" min={0} step="0.01" {...register(`extraWorks.${n}.amount`, { valueAsNumber: true })} className={cn(inputClass, "h-10")} />
                            </Field>
                            <Field label="Reference" htmlFor={`extraWorks.${n}.reference`} error={error?.reference?.message}>
                                <input id={`extraWorks.${n}.reference`} placeholder="WO-000123" {...register(`extraWorks.${n}.reference`)} className={cn(inputClass, "h-10")} />
                            </Field>
                            <button type="button" aria-label={`Remove line ${n + 1}`} onClick={() => remove(n)} className="mt-7 grid size-10 place-items-center rounded-control border border-border text-ink-3 hover:bg-bg hover:text-danger">
                                <Trash2 className="size-4" />
                            </button>
                        </div>
                    );
                })}
                <button type="button" onClick={() => append({ description: "", amount: 0, reference: "" })} className={SMALL_BUTTON}>
                    <Plus className="size-4" /> Add a line
                </button>
                <Field label="Notes" htmlFor="notes" error={errors.notes?.message} hint="Printed on the invoice">
                    <textarea id="notes" rows={3} {...register("notes")} className={cn(inputClass, "py-2")} />
                </Field>
            </div>
            <FormFooter error={errors.root?.message} pending={isSubmitting} label="Save draft" onClose={onClose} />
        </form>
    );
}
