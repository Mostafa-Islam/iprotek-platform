"use client";
/**
 * File: features/privileges/components/tiers-panel.tsx
 * Purpose: Card tiers for the office (Step 44): cards in their own colour with who gets them, add / edit / delete. Saving brings the
 *          automatic cards up to date at once.
 */
import { useState } from "react";
import { useForm, useWatch, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Crown, Pencil, Plus, Trash2, WandSparkles } from "lucide-react";
import Badge from "@/components/ui/badge";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import DialogFooter from "@/components/ui/dialog-footer";
import EmptyState from "@/components/ui/empty-state";
import Field, { inputClass } from "@/components/ui/form/field";
import FormSection from "@/components/ui/form/form-section";
import Switch from "@/components/ui/form/switch";
import Modal from "@/components/ui/modal";
import RowMenu from "@/components/ui/row-menu";
import { formatMoney } from "@/lib/format";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import { deleteTier, saveTier } from "../actions";
import { tierFormSchema, toTierPayload, toTierValues, type TierFormValues } from "../schema";
import { RESIDENT_TYPE_LABEL, textOn } from "../tones";
import { RESIDENT_TYPES, type PrivilegeOptions, type Tier } from "../types";
import { Chips, PRIMARY_BUTTON } from "./parts";

type Can = { create: boolean; edit: boolean; delete: boolean };

// "Master tenants · 2 buildings · rent from QAR 120,000"
function ruleText(t: Tier) {
    if (!t.automatic) return "Given by hand";
    const parts = [t.autoTypes.map((x) => RESIDENT_TYPE_LABEL[x]).join(", ") || "Every resident", t.autoBuildings.map((b) => b.name).join(", ") || "every building", t.autoMinRent !== null ? `yearly rent from ${formatMoney(t.autoMinRent)}` : ""];
    return parts.filter(Boolean).join(" · ");
}

export default function TiersPanel({ tiers, options, can }: { tiers: Tier[]; options: PrivilegeOptions; can: Can }) {
    const [editing, setEditing] = useState<Tier | "new" | null>(null);
    const [removing, setRemoving] = useState<Tier | null>(null);
    const { pending, error, setError, run } = useAction();

    return (
        <div className="space-y-4">
            {can.create && (
                <div className="flex justify-end">
                    <button type="button" onClick={() => setEditing("new")} className={PRIMARY_BUTTON}>
                        <Plus className="size-4" /> Add Tier
                    </button>
                </div>
            )}
            {tiers.length === 0 ? (
                <EmptyState icon={Crown} title="No card tiers yet" description="Add e.g. Silver, Gold and Platinum, and say who gets them." />
            ) : (
                <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {tiers.map((t) => (
                        <li key={t.id} className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
                            <div className="flex items-center justify-between px-5 py-4" style={{ backgroundColor: t.color, color: textOn(t.color) }}>
                                <p className="text-h3 font-semibold">{t.name}</p>
                                <span className="text-small font-medium">{t.cardCount} card(s)</span>
                            </div>
                            <div className="space-y-3 p-5">
                                <p className="text-small whitespace-pre-line text-ink-2">{t.benefits}</p>
                                <p className="flex items-start gap-2 text-caption text-ink-3">
                                    <WandSparkles className="mt-0.5 size-3.5 shrink-0" /> {ruleText(t)}
                                </p>
                                <div className="flex items-center gap-2">
                                    <Badge>Rank {t.rank}</Badge>
                                    <Badge>{t.validMonths} months</Badge>
                                    {t.status === "INACTIVE" && <Badge tone="warning">Inactive</Badge>}
                                    <span className="ms-auto">
                                        <RowMenu
                                            items={[
                                                { label: "Edit", icon: Pencil, onSelect: () => setEditing(t), hidden: !can.edit },
                                                { label: "Delete", icon: Trash2, danger: true, hidden: !can.delete, onSelect: () => (setError(null), setRemoving(t)) },
                                            ]}
                                        />
                                    </span>
                                </div>
                            </div>
                        </li>
                    ))}
                </ul>
            )}

            <Modal open={editing !== null} onClose={() => setEditing(null)} icon={Crown} title={editing === "new" ? "Add Tier" : "Edit Tier"} description="The highest rank a resident qualifies for wins" className="max-w-2xl">
                {editing && <TierForm tier={editing === "new" ? undefined : editing} nextRank={Math.max(0, ...tiers.map((t) => t.rank)) + 1} options={options} onClose={() => setEditing(null)} />}
            </Modal>
            <ConfirmDialog open={!!removing} title={`Delete ${removing?.name ?? ""}?`} message="Only a tier without any card can be deleted." confirmLabel="Delete" pending={pending} error={error} onClose={() => setRemoving(null)} onConfirm={() => removing && run(() => deleteTier(removing.id), () => setRemoving(null))} />
        </div>
    );
}

function TierForm({ tier, nextRank, options, onClose }: { tier?: Tier; nextRank: number; options: PrivilegeOptions; onClose: () => void }) {
    const { register, control, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<TierFormValues>({ resolver: zodResolver(tierFormSchema), mode: "onTouched", defaultValues: toTierValues(tier, nextRank) });
    const automatic = useWatch({ control, name: "automatic" });

    const onSubmit = async (v: TierFormValues) => {
        const result = await saveTier(tier?.id, toTierPayload(v));
        if (!result.ok) return setError("root", { message: result.error });
        onClose();
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex max-h-[calc(90vh-80px)] flex-col">
            <div className="flex-1 space-y-8 overflow-y-auto p-6">
                {/* ---------- The card ---------- */}
                <FormSection icon={Crown} title="The card">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Name" htmlFor="name" required error={errors.name?.message}>
                            <input id="name" {...register("name")} placeholder="e.g. Gold" aria-invalid={!!errors.name} className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="Arabic name" htmlFor="nameAr" error={errors.nameAr?.message}>
                            <input id="nameAr" dir="rtl" {...register("nameAr")} className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="Colour" htmlFor="color" error={errors.color?.message}>
                            <input id="color" type="color" {...register("color")} className="h-10 w-full rounded-control border border-border bg-surface p-1" />
                        </Field>
                        <Field label="Rank" htmlFor="rank" error={errors.rank?.message} hint="Higher = better">
                            <input id="rank" type="number" {...register("rank", { valueAsNumber: true })} aria-invalid={!!errors.rank} className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="Valid for (months)" htmlFor="validMonths" error={errors.validMonths?.message} hint="It also ends when the resident moves out">
                            <input id="validMonths" type="number" {...register("validMonths", { valueAsNumber: true })} aria-invalid={!!errors.validMonths} className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="Status" htmlFor="status" hint="Inactive = no new cards">
                            <select id="status" {...register("status")} className={cn(inputClass, "h-10")}>
                                <option value="ACTIVE">Active</option>
                                <option value="INACTIVE">Inactive</option>
                            </select>
                        </Field>
                    </div>
                    <Field label="Benefits" htmlFor="benefits" required error={errors.benefits?.message} hint="Shown to residents as you type it">
                        <textarea id="benefits" rows={3} {...register("benefits")} aria-invalid={!!errors.benefits} className={cn(inputClass, "py-2")} />
                    </Field>
                </FormSection>

                {/* ---------- Who gets it ---------- */}
                <FormSection icon={WandSparkles} title="Who gets it">
                    <Controller control={control} name="automatic" render={({ field }) => <Switch checked={field.value} onChange={field.onChange} label="Give it automatically" description="Every rule below that you fill in must fit. Off = only by hand" />} />
                    {automatic && (
                        <>
                            <Field label="Resident types" hint="None chosen = every type">
                                <Controller control={control} name="autoTypes" render={({ field }) => <Chips value={field.value} onChange={field.onChange} options={RESIDENT_TYPES.map((value) => ({ value: value as string, label: RESIDENT_TYPE_LABEL[value] }))} />} />
                            </Field>
                            <Field label="Buildings" hint="None chosen = every building">
                                <Controller control={control} name="autoBuildingIds" render={({ field }) => <Chips value={field.value} onChange={field.onChange} options={options.buildings.map((b) => ({ value: b.id, label: b.name }))} />} />
                            </Field>
                            <Field label="Yearly rent from (QAR)" htmlFor="autoMinRent" error={errors.autoMinRent?.message} hint="Empty = no rent rule. Needs Leasing & Contracts; only the Master Tenant has a lease">
                                <input id="autoMinRent" inputMode="decimal" {...register("autoMinRent")} className={cn(inputClass, "h-10 sm:w-60")} />
                            </Field>
                        </>
                    )}
                </FormSection>
            </div>
            <DialogFooter label={tier ? "Save Changes" : "Add Tier"} pending={isSubmitting} error={errors.root?.message} onClose={onClose} />
        </form>
    );
}
