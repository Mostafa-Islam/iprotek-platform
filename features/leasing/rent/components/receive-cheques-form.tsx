"use client";
/**
 * File: features/leasing/rent/components/receive-cheques-form.tsx
 * Purpose: "Receive cheques" (Step 39, rent.create): several post-dated cheques at once — one bank and drawer, then a row per
 *          cheque (number, amount, date, the installment it pays). The rows are suggested by the API (open installments without
 *          a cheque; fewer cheques than installments → bigger cheques). Typing the first number fills the next ones (101, 102…).
 *          On a signed lease the installments are the planned ones; the cheques are linked when the lease is activated.
 */
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ListOrdered, Plus, Trash2 } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { receiveCheques } from "../actions";
import { chequesFormSchema, type ChequesFormValues } from "../schema";
import type { LeaseMoney } from "../types";
import { FormFooter, SMALL_BUTTON } from "./step-dialog";

export default function ReceiveChequesForm({ lease, onClose }: { lease: LeaseMoney; onClose: () => void }) {
    // Installments a cheque can pay: the open ones, or the planned ones of a signed lease
    const open = lease.installments.length
        ? lease.installments.filter((i) => i.balance > 0).map((i) => ({ number: i.number, dueDate: i.dueDate, amount: i.balance }))
        : lease.preview;
    const suggested = lease.chequeSuggestions.length ? lease.chequeSuggestions : open.slice(0, 1).map((i) => ({ installmentNumber: i.number, amount: i.amount, chequeDate: i.dueDate }));

    const {
        control,
        register,
        handleSubmit,
        getValues,
        setValue,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<ChequesFormValues>({
        resolver: zodResolver(chequesFormSchema),
        defaultValues: { receivedOn: lease.today, bankName: "", drawerName: lease.tenantName, cheques: suggested.map((c) => ({ ...c, chequeNumber: "" })) },
    });
    const { fields, append, remove } = useFieldArray({ control, name: "cheques" });

    // 000101 → 000102, 000103… (keeps the leading zeros)
    const fillNumbers = () => {
        const first = getValues("cheques.0.chequeNumber").trim();
        if (!/^\d+$/.test(first)) return setError("cheques.0.chequeNumber", { message: "Type the first number (digits)" });
        fields.forEach((_, n) => setValue(`cheques.${n}.chequeNumber`, String(BigInt(first) + BigInt(n)).padStart(first.length, "0"), { shouldValidate: true }));
    };

    const addRow = () => {
        const used = new Set(getValues("cheques").map((c) => c.installmentNumber));
        const next = open.find((i) => !used.has(i.number)) ?? open[open.length - 1];
        append({ chequeNumber: "", amount: next.amount, chequeDate: next.dueDate, installmentNumber: next.number });
    };

    const onSubmit = async (v: ChequesFormValues) => {
        const result = await receiveCheques(lease.contractId, { ...v, notes: null });
        if (!result.ok) return setError("root", { message: result.error });
        onClose();
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex min-h-0 flex-col">
            <div className="space-y-5 overflow-y-auto p-6">
                <div className="grid gap-4 sm:grid-cols-3">
                    <Field label="Received on" htmlFor="receivedOn" required error={errors.receivedOn?.message}>
                        <input id="receivedOn" type="date" max={lease.today} {...register("receivedOn")} className={cn(inputClass, "h-10")} />
                    </Field>
                    <Field label="Bank" htmlFor="bankName" required error={errors.bankName?.message}>
                        <input id="bankName" {...register("bankName")} placeholder="e.g. Qatar National Bank" className={cn(inputClass, "h-10")} />
                    </Field>
                    <Field label="Name on the account" htmlFor="drawerName" required error={errors.drawerName?.message}>
                        <input id="drawerName" {...register("drawerName")} className={cn(inputClass, "h-10")} />
                    </Field>
                </div>

                {/* ---------- One row per cheque ---------- */}
                <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                        <p className="me-auto text-small font-medium text-ink">{fields.length} cheque(s)</p>
                        <button type="button" onClick={fillNumbers} className={SMALL_BUTTON}>
                            <ListOrdered className="size-4" />
                            Number them in order
                        </button>
                        <button type="button" onClick={addRow} className={SMALL_BUTTON}>
                            <Plus className="size-4" />
                            Add cheque
                        </button>
                    </div>
                    <div className="overflow-x-auto rounded-control border border-border">
                        <table className="w-full text-small">
                            <thead className="bg-bg/60 text-start text-caption text-ink-3">
                                <tr>
                                    {["Cheque no.", "Amount (QAR)", "Cheque date", "Pays installment", ""].map((h) => (
                                        <th key={h} className="px-3 py-2 text-start font-medium">
                                            {h}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {fields.map((f, n) => {
                                    const err = errors.cheques?.[n];
                                    return (
                                        <tr key={f.id}>
                                            <td className="px-3 py-2">
                                                <input aria-label={`Number of cheque ${n + 1}`} aria-invalid={!!err?.chequeNumber} {...register(`cheques.${n}.chequeNumber`)} className={cn(inputClass, "h-9 w-32")} />
                                            </td>
                                            <td className="px-3 py-2">
                                                <input type="number" step="0.01" aria-label={`Amount of cheque ${n + 1}`} aria-invalid={!!err?.amount} {...register(`cheques.${n}.amount`, { valueAsNumber: true })} className={cn(inputClass, "h-9 w-32")} />
                                            </td>
                                            <td className="px-3 py-2">
                                                <input type="date" aria-label={`Date of cheque ${n + 1}`} aria-invalid={!!err?.chequeDate} {...register(`cheques.${n}.chequeDate`)} className={cn(inputClass, "h-9 w-40")} />
                                            </td>
                                            <td className="px-3 py-2">
                                                <select aria-label={`Installment of cheque ${n + 1}`} {...register(`cheques.${n}.installmentNumber`, { valueAsNumber: true })} className={cn(inputClass, "h-9 w-48")}>
                                                    {open.map((i) => (
                                                        <option key={i.number} value={i.number}>
                                                            {i.number} · {formatDate(i.dueDate)}
                                                        </option>
                                                    ))}
                                                </select>
                                            </td>
                                            <td className="px-3 py-2">
                                                <button type="button" onClick={() => remove(n)} disabled={fields.length === 1} aria-label={`Remove cheque ${n + 1}`} className="rounded-control p-2 text-ink-3 hover:bg-bg disabled:opacity-40">
                                                    <Trash2 className="size-4" />
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                    {errors.cheques && <p className="text-caption text-danger-ink">Check the cheques marked in red: each needs a number, an amount and a date.</p>}
                </div>
            </div>
            <FormFooter error={errors.root?.message} pending={isSubmitting} label="Save cheques" onClose={onClose} />
        </form>
    );
}
