"use client";
/**
 * File: features/leasing/rent/components/payment-form.tsx
 * Purpose: "Record payment" (Step 39, rent.create): date, amount, cash / bank transfer / card, reference. The payment goes to
 *          the oldest installments first; "Choose the installments" opens a split that must add up to the amount. Cheques are
 *          not typed here — a cheque becomes a payment when it clears. After saving: the receipt's print page.
 */
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Field, { inputClass } from "@/components/ui/form/field";
import Switch from "@/components/ui/form/switch";
import FormattedDate from "@/components/ui/formatted-date";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { recordPayment } from "../actions";
import { paymentFormSchema, type PaymentFormValues } from "../schema";
import { METHOD_LABEL } from "../tones";
import { OFFICE_METHODS, type Installment } from "../types";
import { FormFooter } from "./step-dialog";

type PaymentFormProps = { contractId: string; open: Installment[]; today: string; onClose: () => void };

export default function PaymentForm({ contractId, open, today, onClose }: PaymentFormProps) {
    const router = useRouter();
    const {
        control,
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<PaymentFormValues>({
        resolver: zodResolver(paymentFormSchema),
        defaultValues: { receivedOn: today, amount: open[0]?.balance, method: "BANK_TRANSFER", reference: "", notes: "", custom: false, split: open.map((i) => ({ installmentId: i.id })) },
    });
    const custom = useWatch({ control, name: "custom" });
    const split = useWatch({ control, name: "split" });
    const total = split.reduce((a, s) => a + Math.round((s.amount || 0) * 100), 0) / 100;

    const onSubmit = async (v: PaymentFormValues) => {
        const lines = v.split.filter((s) => s.amount).map((s) => ({ installmentId: s.installmentId, amount: s.amount! }));
        if (v.custom && !lines.length) return setError("root", { message: "Enter an amount for at least one installment" });
        const result = await recordPayment(contractId, { receivedOn: v.receivedOn, amount: v.amount, method: v.method, reference: v.reference || null, notes: v.notes || null, allocations: v.custom ? lines : null });
        if (!result.ok) return setError("root", { message: result.error });
        router.push(`/rent/receipts/${result.data.receiptId}`);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex min-h-0 flex-col">
            <div className="space-y-4 overflow-y-auto p-6">
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Received on" htmlFor="receivedOn" required error={errors.receivedOn?.message}>
                        <input id="receivedOn" type="date" max={today} {...register("receivedOn")} className={cn(inputClass, "h-10")} />
                    </Field>
                    <Field label="Amount (QAR)" htmlFor="amount" required error={errors.amount?.message}>
                        <input id="amount" type="number" step="0.01" min={0} {...register("amount", { valueAsNumber: true })} className={cn(inputClass, "h-10")} />
                    </Field>
                    <Field label="Method" htmlFor="method" required hint="Cheques: use the Cheques tab">
                        <select id="method" {...register("method")} className={cn(inputClass, "h-10")}>
                            {OFFICE_METHODS.map((m) => (
                                <option key={m} value={m}>
                                    {METHOD_LABEL[m]}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <Field label="Reference" htmlFor="reference" error={errors.reference?.message} hint="Transfer / card number">
                        <input id="reference" {...register("reference")} className={cn(inputClass, "h-10")} />
                    </Field>
                </div>
                <Field label="Notes" htmlFor="notes" error={errors.notes?.message}>
                    <textarea id="notes" rows={2} {...register("notes")} className={cn(inputClass, "py-2")} />
                </Field>

                {/* ---------- Which installments ---------- */}
                <Controller
                    control={control}
                    name="custom"
                    render={({ field }) => <Switch checked={field.value} onChange={field.onChange} label="Choose the installments" description="Off: the oldest unpaid installment is paid first" />}
                />
                {custom && (
                    <div className="rounded-control border border-border">
                        <ul className="max-h-64 divide-y divide-border overflow-y-auto">
                            {open.map((i, n) => (
                                <li key={i.id} className="flex items-center gap-3 px-3 py-2 text-small">
                                    <span className="flex-1 text-ink">
                                        {i.number} · due <FormattedDate value={i.dueDate} />
                                        <span className="block text-caption text-ink-3">{formatMoney(i.balance)} to pay</span>
                                    </span>
                                    <input
                                        type="number"
                                        step="0.01"
                                        min={0}
                                        max={i.balance}
                                        aria-label={`Amount for installment ${i.number}`}
                                        {...register(`split.${n}.amount`, { setValueAs: (v) => (v === "" || v === null || v === undefined ? undefined : Number(v)) })}
                                        className={cn(inputClass, "h-9 w-36")}
                                    />
                                </li>
                            ))}
                        </ul>
                        <p className="border-t border-border bg-bg/60 px-3 py-2 text-end text-small font-medium text-ink-2">Split total {formatMoney(total)}</p>
                    </div>
                )}
            </div>
            <FormFooter error={errors.root?.message} pending={isSubmitting} label="Save and open receipt" onClose={onClose} />
        </form>
    );
}
