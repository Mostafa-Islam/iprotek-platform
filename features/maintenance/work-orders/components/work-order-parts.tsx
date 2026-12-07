"use client";
/**
 * File: features/maintenance/work-orders/components/work-order-parts.tsx
 * Purpose: "Parts Used" card of the work-order page:
 *          - lines: part, store, used (issued − returned), cost frozen at issue time, who / when
 *          - "Issue Part" (part → store with stock → quantity) and "Return" per line, only while the work order
 *            is open / in progress / on hold and the user has work-orders.edit (technicians: their own work orders)
 *          - cost summary: labor + parts = total
 *          The API applies the rules (never below 0 → "Only 3 pcs left in Main Store"); its message is shown here.
 */
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Package, PackageMinus, Plus, Undo2 } from "lucide-react";
import FormattedDate from "@/components/ui/formatted-date";
import Field, { inputClass } from "@/components/ui/form/field";
import Modal from "@/components/ui/modal";
import SectionCard from "@/components/ui/section-card";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { issueFormSchema, quantityProblem, type IssueFormValues } from "../../parts/schema";
import { formatQuantity, UNIT_LABEL } from "../../parts/tones";
import { issueWorkOrderPart, returnWorkOrderPart } from "../actions";
import type { IssuablePart, WorkOrderPartLine } from "../types";

type WorkOrderPartsProps = {
    workOrderId: string;
    lines: WorkOrderPartLine[];
    partsOptions: IssuablePart[]; // empty when the user can't issue
    editable: boolean;            // work-orders.edit + status open / in progress / on hold
    laborCost?: number;
    partsCost: number;
    totalCost: number;
};

export default function WorkOrderParts({ workOrderId, lines, partsOptions, editable, laborCost, partsCost, totalCost }: WorkOrderPartsProps) {
    const [issuing, setIssuing] = useState(false);
    const [returning, setReturning] = useState<WorkOrderPartLine | null>(null);

    return (
        <SectionCard icon={Package} title={`Parts Used (${lines.length})`} description={editable ? "Issue parts from a store; return what wasn't used" : "Parts can be changed while the work order is open"}>
            {editable && (
                <div className="mb-4 flex justify-end">
                    <button
                        type="button"
                        onClick={() => setIssuing(true)}
                        disabled={partsOptions.length === 0}
                        title={partsOptions.length === 0 ? "No parts in stock" : undefined}
                        className="inline-flex h-9 items-center gap-2 rounded-control bg-primary-600 px-4 font-medium text-white hover:bg-primary-700 disabled:opacity-60"
                    >
                        <Plus className="size-4" />
                        Issue Part
                    </button>
                </div>
            )}

            {/* ---------- Lines ---------- */}
            {lines.length === 0 ? (
                <p className="text-ink-3">No parts issued.</p>
            ) : (
                <ul className="divide-y divide-border">
                    {lines.map((l) => (
                        <li key={l.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                            <div className="min-w-0">
                                <p className="font-medium text-ink">
                                    <span className="font-mono">{l.part.partCode}</span> — {l.part.name}
                                </p>
                                <p className="text-caption text-ink-3">
                                    {formatQuantity(l.quantity, l.part.unit)} from {l.storeName}
                                    {l.returnedQuantity > 0 && ` · ${formatQuantity(l.returnedQuantity, l.part.unit)} returned`} · {l.issuedByName} · <FormattedDate value={l.issuedAt} />
                                </p>
                            </div>
                            <div className="flex items-center gap-3">
                                <div className="text-end">
                                    <p className="font-semibold tabular-nums text-ink">{formatMoney(l.cost)}</p>
                                    <p className="text-caption text-ink-3">
                                        {formatQuantity(l.returnable, l.part.unit)} @ {formatMoney(l.unitCost)}
                                    </p>
                                </div>
                                {editable && l.returnable > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => setReturning(l)}
                                        className="inline-flex h-8 items-center gap-1.5 rounded-control border border-border bg-surface px-3 text-small font-medium text-ink-2 hover:bg-bg"
                                    >
                                        <Undo2 className="size-3.5" />
                                        Return
                                    </button>
                                )}
                            </div>
                        </li>
                    ))}
                </ul>
            )}

            {/* ---------- Cost summary ---------- */}
            <dl className="mt-4 space-y-1 rounded-control bg-bg p-3 text-small">
                <div className="flex justify-between">
                    <dt className="text-ink-3">Labor cost</dt>
                    <dd className="tabular-nums text-ink-2">{laborCost === undefined ? "-" : formatMoney(laborCost)}</dd>
                </div>
                <div className="flex justify-between">
                    <dt className="text-ink-3">Parts cost</dt>
                    <dd className="tabular-nums text-ink-2">{formatMoney(partsCost)}</dd>
                </div>
                <div className="flex justify-between border-t border-border pt-1 font-semibold">
                    <dt className="text-ink">Total cost</dt>
                    <dd className="tabular-nums text-ink">{formatMoney(totalCost)}</dd>
                </div>
            </dl>

            {/* Issue / Return forms — mount only while open */}
            <Modal open={issuing} onClose={() => setIssuing(false)} className="max-w-xl" icon={PackageMinus} title="Issue Part" description="Takes the part out of the store's stock">
                {issuing && <IssueForm workOrderId={workOrderId} parts={partsOptions} onClose={() => setIssuing(false)} />}
            </Modal>
            <Modal open={!!returning} onClose={() => setReturning(null)} className="max-w-md" icon={Undo2} title="Return Part" description={returning ? `${returning.part.partCode} → ${returning.storeName}` : ""}>
                {returning && <ReturnForm workOrderId={workOrderId} line={returning} onClose={() => setReturning(null)} />}
            </Modal>
        </SectionCard>
    );
}

// Part → store (only stores holding it) → quantity
function IssueForm({ workOrderId, parts, onClose }: { workOrderId: string; parts: IssuablePart[]; onClose: () => void }) {
    const {
        register,
        control,
        handleSubmit,
        setValue,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<IssueFormValues>({ resolver: zodResolver(issueFormSchema), defaultValues: { partId: "", storeId: "", quantity: "1" } });
    const [partId, storeId] = useWatch({ control, name: ["partId", "storeId"] });
    const part = parts.find((p) => p.id === partId);
    const store = part?.stock.find((s) => s.storeId === storeId);

    const onSubmit = async (v: IssueFormValues) => {
        if (!part) return;
        const problem = quantityProblem(v.quantity, part.unit);
        if (problem) return setError("quantity", { message: problem });
        const result = await issueWorkOrderPart(workOrderId, { partId: v.partId, storeId: v.storeId, quantity: Number(v.quantity) });
        if (!result.ok) return setError("root", { message: result.error });
        onClose();
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col">
            <div className="space-y-4 p-6">
                <Field label="Part" htmlFor="partId" required error={errors.partId?.message}>
                    <select
                        id="partId"
                        {...register("partId", {
                            // New part → pick its only store at once, otherwise ask again
                            onChange: (e) => {
                                const next = parts.find((p) => p.id === e.target.value);
                                setValue("storeId", next?.stock.length === 1 ? next.stock[0].storeId : "");
                            },
                        })}
                        aria-invalid={!!errors.partId}
                        className={cn(inputClass, "h-10")}
                    >
                        <option value="">Select part</option>
                        {parts.map((p) => (
                            <option key={p.id} value={p.id}>
                                {p.partCode} — {p.name} ({formatQuantity(p.stock.reduce((sum, s) => sum + s.quantity, 0), p.unit)})
                            </option>
                        ))}
                    </select>
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="From store" htmlFor="storeId" required error={errors.storeId?.message}>
                        <select id="storeId" {...register("storeId")} aria-invalid={!!errors.storeId} disabled={!part} className={cn(inputClass, "h-10")}>
                            <option value="">Select store</option>
                            {part?.stock.map((s) => (
                                <option key={s.storeId} value={s.storeId}>
                                    {s.storeName} ({formatQuantity(s.quantity, part.unit)})
                                </option>
                            ))}
                        </select>
                    </Field>
                    <Field
                        label={`Quantity${part ? ` (${UNIT_LABEL[part.unit]})` : ""}`}
                        htmlFor="quantity"
                        required
                        error={errors.quantity?.message}
                        hint={part && store ? `${formatQuantity(store.quantity, part.unit)} available · ${formatMoney(part.unitCost)} each` : undefined}
                    >
                        <input id="quantity" inputMode="decimal" {...register("quantity")} aria-invalid={!!errors.quantity} className={cn(inputClass, "h-10")} />
                    </Field>
                </div>
            </div>
            <FormFooter error={errors.root?.message} pending={isSubmitting} label="Issue Part" onCancel={onClose} />
        </form>
    );
}

// How much of the line goes back (default: all that is left)
function ReturnForm({ workOrderId, line, onClose }: { workOrderId: string; line: WorkOrderPartLine; onClose: () => void }) {
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<{ quantity: string }>({ defaultValues: { quantity: String(line.returnable) } });

    const onSubmit = async (v: { quantity: string }) => {
        const problem = quantityProblem(v.quantity, line.part.unit);
        if (problem) return setError("quantity", { message: problem });
        if (Number(v.quantity) > line.returnable) return setError("quantity", { message: `At most ${formatQuantity(line.returnable, line.part.unit)}` });
        const result = await returnWorkOrderPart(workOrderId, line.id, Number(v.quantity));
        if (!result.ok) return setError("root", { message: result.error });
        onClose();
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col">
            <div className="p-6">
                <Field label={`Quantity (${UNIT_LABEL[line.part.unit]})`} htmlFor="returnQuantity" required error={errors.quantity?.message} hint={`Goes back to ${line.storeName}`}>
                    <input id="returnQuantity" inputMode="decimal" {...register("quantity")} aria-invalid={!!errors.quantity} className={cn(inputClass, "h-10")} />
                </Field>
            </div>
            <FormFooter error={errors.root?.message} pending={isSubmitting} label="Return" onCancel={onClose} />
        </form>
    );
}

// Footer of the two small forms
function FormFooter({ error, pending, label, onCancel }: { error?: string; pending: boolean; label: string; onCancel: () => void }) {
    return (
        <div className="flex items-center justify-end gap-2 border-t border-border bg-bg/60 px-6 py-4">
            {error && <p role="alert" className="me-auto text-small font-medium text-danger">{error}</p>}
            <button type="button" onClick={onCancel} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                Cancel
            </button>
            <button type="submit" disabled={pending} className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60">
                {pending && <Loader2 className="size-4 animate-spin" />}
                {label}
            </button>
        </div>
    );
}
