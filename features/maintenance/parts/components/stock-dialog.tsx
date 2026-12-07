"use client";
/**
 * File: features/maintenance/parts/components/stock-dialog.tsx
 * Purpose: Modal body for the 3 stock actions of a part (one form, fields by action):
 *          - Receive  → store (active), quantity, unit cost (QAR, becomes the part's cost), vendor, invoice no., note
 *          - Adjust   → store, counted quantity (0 allowed), reason (required) — the history keeps the difference
 *          - Transfer → from (stores holding it) → to (active, another store), quantity, note
 *          The API applies the same rules; "Only 3 pcs left in Main Store" (409) is shown in the footer.
 */
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { adjustPart, receivePart, transferPart } from "../actions";
import { amountText, quantityProblem, stockFormSchema, type StockFormValues } from "../schema";
import { formatQuantity, UNIT_LABEL } from "../tones";
import type { Part, PartFormOptions } from "../types";

export type StockAction = "receive" | "adjust" | "transfer";

// The part fields the dialog needs
export type StockPart = Pick<Part, "id" | "partCode" | "name" | "unit" | "unitCost" | "stock" | "defaultVendor">;

type StockDialogProps = {
    action: StockAction;
    part: StockPart;
    options: Pick<PartFormOptions, "stores" | "vendors">;
    onCancel: () => void;
    onDone: (message: string) => void;
};

// Button text of each action
export const STOCK_ACTION_LABEL: Record<StockAction, string> = { receive: "Receive Stock", adjust: "Adjust Stock", transfer: "Transfer Stock" };

export default function StockDialog({ action, part, options, onCancel, onDone }: StockDialogProps) {
    const inStore = (storeId: string) => part.stock.find((s) => s.storeId === storeId)?.quantity ?? 0;
    const activeStores = options.stores.filter((s) => s.status === "ACTIVE");
    // Transfer: only stores that hold the part can give
    const fromStores = action === "transfer" ? options.stores.filter((s) => inStore(s.id) > 0) : action === "receive" ? activeStores : options.stores;

    const {
        register,
        control,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<StockFormValues>({
        resolver: zodResolver(stockFormSchema),
        defaultValues: {
            storeId: fromStores.length === 1 ? fromStores[0].id : "",
            toStoreId: "",
            quantity: "",
            unitCost: String(part.unitCost),
            vendorId: part.defaultVendor?.status === "ACTIVE" ? part.defaultVendor.id : "",
            reference: "",
            note: "",
        },
    });
    const [storeId, quantity, unitCost] = useWatch({ control, name: ["storeId", "quantity", "unitCost"] });

    const onSubmit = async (v: StockFormValues) => {
        // Same checks as the API, shown next to the field
        const problem = quantityProblem(v.quantity, part.unit, { allowZero: action === "adjust" });
        if (problem) return setError("quantity", { message: problem });

        if (action === "receive") {
            if (!amountText.safeParse(v.unitCost).success) return setError("unitCost", { message: "A number like 12.50" });
            const result = await receivePart(part.id, {
                storeId: v.storeId,
                quantity: Number(v.quantity),
                unitCost: Number(v.unitCost),
                vendorId: v.vendorId || null,
                reference: v.reference || null,
                note: v.note || null,
            });
            return result.ok ? onDone(result.data.message) : setError("root", { message: result.error });
        }
        if (action === "adjust") {
            if (v.note.length < 3) return setError("note", { message: "Write the reason (at least 3 characters)" });
            const result = await adjustPart(part.id, { storeId: v.storeId, newQuantity: Number(v.quantity), reason: v.note });
            return result.ok ? onDone(result.data.message) : setError("root", { message: result.error });
        }
        if (!v.toStoreId) return setError("toStoreId", { message: "Select the store to move to" });
        if (v.toStoreId === v.storeId) return setError("toStoreId", { message: "Pick two different stores" });
        const result = await transferPart(part.id, { fromStoreId: v.storeId, toStoreId: v.toStoreId, quantity: Number(v.quantity), note: v.note || null });
        return result.ok ? onDone(result.data.message) : setError("root", { message: result.error });
    };

    const unit = UNIT_LABEL[part.unit];
    const total = action === "receive" && Number(quantity) > 0 && Number(unitCost) >= 0 ? Number(quantity) * Number(unitCost) : null;

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col">
            <div className="space-y-5 p-6">
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field
                        label={action === "transfer" ? "From store" : "Store"}
                        htmlFor="storeId"
                        required
                        error={errors.storeId?.message}
                        hint={storeId ? `${formatQuantity(inStore(storeId), part.unit)} there now` : undefined}
                    >
                        <select id="storeId" {...register("storeId")} aria-invalid={!!errors.storeId} className={cn(inputClass, "h-10")}>
                            <option value="">Select store</option>
                            {fromStores.map((s) => (
                                <option key={s.id} value={s.id}>
                                    {s.name} ({formatQuantity(inStore(s.id), part.unit)}){s.status === "INACTIVE" ? " — inactive" : ""}
                                </option>
                            ))}
                        </select>
                    </Field>

                    {action === "transfer" && (
                        <Field label="To store" htmlFor="toStoreId" required error={errors.toStoreId?.message}>
                            <select id="toStoreId" {...register("toStoreId")} aria-invalid={!!errors.toStoreId} className={cn(inputClass, "h-10")}>
                                <option value="">Select store</option>
                                {activeStores
                                    .filter((s) => s.id !== storeId)
                                    .map((s) => (
                                        <option key={s.id} value={s.id}>
                                            {s.name}
                                        </option>
                                    ))}
                            </select>
                        </Field>
                    )}

                    <Field
                        label={action === "adjust" ? `Counted quantity (${unit})` : `Quantity (${unit})`}
                        htmlFor="quantity"
                        required
                        error={errors.quantity?.message}
                        hint={action === "adjust" ? "What is really on the shelf" : undefined}
                    >
                        <input id="quantity" inputMode="decimal" {...register("quantity")} aria-invalid={!!errors.quantity} className={cn(inputClass, "h-10")} />
                    </Field>

                    {action === "receive" && (
                        <Field label="Unit cost (QAR)" htmlFor="unitCost" required error={errors.unitCost?.message} hint={total !== null ? `Total ${formatMoney(total)}` : "Becomes the part's cost"}>
                            <input id="unitCost" inputMode="decimal" {...register("unitCost")} aria-invalid={!!errors.unitCost} className={cn(inputClass, "h-10")} />
                        </Field>
                    )}
                </div>

                {action === "receive" && (
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Vendor" htmlFor="vendorId">
                            <select id="vendorId" {...register("vendorId")} className={cn(inputClass, "h-10")}>
                                <option value="">No vendor</option>
                                {options.vendors
                                    .filter((v) => v.status === "ACTIVE")
                                    .map((v) => (
                                        <option key={v.id} value={v.id}>
                                            {v.name}
                                        </option>
                                    ))}
                            </select>
                        </Field>
                        <Field label="Invoice / delivery note no." htmlFor="reference" error={errors.reference?.message}>
                            <input id="reference" {...register("reference")} placeholder="e.g. INV-2431" className={cn(inputClass, "h-10")} />
                        </Field>
                    </div>
                )}

                <Field label={action === "adjust" ? "Reason" : "Note"} htmlFor="note" required={action === "adjust"} error={errors.note?.message}>
                    <textarea
                        id="note"
                        rows={2}
                        {...register("note")}
                        aria-invalid={!!errors.note}
                        placeholder={action === "adjust" ? "e.g. Monthly count, damaged items" : "Optional"}
                        className={cn(inputClass, "py-2")}
                    />
                </Field>
            </div>

            {/* ---------- Footer ---------- */}
            <div className="flex items-center justify-end gap-2 border-t border-border bg-bg/60 px-6 py-4">
                {errors.root && <p role="alert" className="me-auto text-small font-medium text-danger">{errors.root.message}</p>}
                <button type="button" onClick={onCancel} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                    Cancel
                </button>
                <button type="submit" disabled={isSubmitting} className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60">
                    {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                    {STOCK_ACTION_LABEL[action]}
                </button>
            </div>
        </form>
    );
}
