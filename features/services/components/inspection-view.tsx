"use client";
/**
 * File: features/services/components/inspection-view.tsx
 * Purpose: A move-in / move-out form that can't be edited — closed, cancelled, waiting for the second signature, or a user who may
 *          only look (Step 43): checklist with both conditions, meters with the use, keys,
 *          signatures. A damaged item of a closed form can be sent as a deposit deduction (move-out, Leasing) and as a work order
 *          (Asset & Maintenance) — once each; the dialog asks the amount / the title.
 */
import { useState } from "react";
import Link from "next/link";
import { Camera, ClipboardCheck, Gauge, KeyRound, PenLine, PiggyBank, Wrench } from "lucide-react";
import Badge from "@/components/ui/badge";
import DialogFooter from "@/components/ui/dialog-footer";
import Field, { inputClass } from "@/components/ui/form/field";
import Modal from "@/components/ui/modal";
import SectionCard from "@/components/ui/section-card";
import { formatMoney } from "@/lib/format";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import { sendDeduction, sendWorkOrder } from "../actions";
import { formPhotoUrl } from "../paths";
import { isWorse } from "../status";
import { CONDITION_LABEL, CONDITION_TONE, METER_LABEL } from "../tones";
import type { FormPhoto, Inspection, InspectionItem } from "../types";
import PhotoPanel from "./photo-panel";
import SignaturesCard from "./signatures-card";

const smallButton = "inline-flex h-8 items-center gap-1.5 rounded-control border border-border bg-surface px-3 text-small font-medium text-ink-2 hover:bg-bg";
const PRIORITIES = [
    { value: "LOW", label: "Low" },
    { value: "MEDIUM", label: "Medium" },
    { value: "HIGH", label: "High" },
    { value: "URGENT", label: "Urgent" },
];

type Dialog = { kind: "deduction" | "work-order"; item: InspectionItem } | { kind: "photos"; title: string; photos: FormPhoto[] };
const TITLE: Record<Dialog["kind"], string> = { deduction: "Send as deposit deduction", "work-order": "Send as work order", photos: "Photos" };

export default function InspectionView({ form, canEdit, staffName }: { form: Inspection; canEdit: boolean; staffName: string }) {
    const [dialog, setDialog] = useState<Dialog | null>(null);
    const out = form.kind === "MOVE_OUT";
    const compare = out && !!form.moveIn;
    const rooms = [...new Set(form.items.map((i) => i.room))];
    const photosButton = (photos: FormPhoto[], title: string) =>
        photos.length > 0 && (
            <button type="button" onClick={() => setDialog({ kind: "photos", title, photos })} className={smallButton}>
                <Camera className="size-3.5" /> {photos.length}
                <span className="sr-only">photo(s) of {title}</span>
            </button>
        );

    return (
        <div className="space-y-6">
            {/* ---------- Checklist ---------- */}
            <SectionCard icon={ClipboardCheck} title="Checklist">
                <div className="space-y-6">
                    {rooms.map((room) => (
                        <section key={room}>
                            <h3 className="mb-2 font-semibold text-primary-700">{room}</h3>
                            <ul className="divide-y divide-border rounded-control border border-border">
                                {form.items
                                    .filter((i) => i.room === room)
                                    .map((i) => (
                                        <li key={i.id} className="flex flex-wrap items-center gap-3 p-3">
                                            <div className="min-w-40 flex-1">
                                                <p className="font-medium text-ink">{i.name}</p>
                                                {i.note && <p className="text-small text-ink-2">{i.note}</p>}
                                                {compare && i.before?.note && <p className="text-caption text-ink-3">At move-in: {i.before.note}</p>}
                                            </div>
                                            {compare && (
                                                <span className="flex items-center gap-1.5 text-caption text-ink-3">
                                                    Move-in {i.before?.condition ? <Badge tone={CONDITION_TONE[i.before.condition]}>{CONDITION_LABEL[i.before.condition]}</Badge> : "—"}
                                                </span>
                                            )}
                                            {i.condition && (
                                                <Badge tone={CONDITION_TONE[i.condition]} dot={isWorse(i.before?.condition, i.condition)}>
                                                    {CONDITION_LABEL[i.condition]}
                                                </Badge>
                                            )}
                                            {photosButton(i.photos, `${i.room} — ${i.name}`)}

                                            {/* Damaged: what it became, or the two buttons */}
                                            {i.condition === "DAMAGED" && (
                                                <div className="flex flex-wrap items-center gap-2">
                                                    {i.depositClaimId ? (
                                                        <Badge tone="indigo">Deduction {formatMoney(i.claimAmount ?? 0)}</Badge>
                                                    ) : (
                                                        canEdit &&
                                                        form.canDeduct && (
                                                            <button type="button" onClick={() => setDialog({ kind: "deduction", item: i })} className={smallButton}>
                                                                <PiggyBank className="size-3.5" /> Deduct from deposit
                                                            </button>
                                                        )
                                                    )}
                                                    {i.workOrderId ? (
                                                        <Link href={`/work-orders/${i.workOrderId}`} className="text-small font-medium text-primary-600 hover:underline">
                                                            {i.workOrderCode}
                                                        </Link>
                                                    ) : (
                                                        canEdit &&
                                                        form.canOrder && (
                                                            <button type="button" onClick={() => setDialog({ kind: "work-order", item: i })} className={smallButton}>
                                                                <Wrench className="size-3.5" /> Work order
                                                            </button>
                                                        )
                                                    )}
                                                </div>
                                            )}
                                        </li>
                                    ))}
                            </ul>
                        </section>
                    ))}
                    {form.notes && <p className="rounded-control bg-bg px-4 py-3 text-small text-ink">{form.notes}</p>}
                </div>
            </SectionCard>

            <div className="grid gap-6 lg:grid-cols-2">
                {/* ---------- Meters ---------- */}
                <SectionCard icon={Gauge} title="Meter readings">
                    <ul className="space-y-3">
                        {form.meters.map((m) => (
                            <li key={m.id} className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <p className="font-medium text-ink">{METER_LABEL[m.type]}</p>
                                    <p className="text-caption text-ink-3">{[m.meterNumber, m.before !== null && `Move-in: ${m.before}`, m.before !== null && m.reading !== null && `Used: ${Math.round((m.reading - m.before) * 1000) / 1000}`].filter(Boolean).join(" · ")}</p>
                                </div>
                                <span className="flex items-center gap-2 font-semibold tabular-nums text-ink">
                                    {m.reading ?? "—"} {photosButton(m.photos, METER_LABEL[m.type])}
                                </span>
                            </li>
                        ))}
                    </ul>
                </SectionCard>

                {/* ---------- Keys ---------- */}
                <SectionCard icon={KeyRound} title={out ? "Keys and cards given back" : "Keys and cards handed over"}>
                    <ul className="space-y-2 text-small">
                        {form.keys.map((k) => (
                            <li key={k.id} className="flex justify-between gap-2">
                                <span className="text-ink-2">{k.name}</span>
                                <span className={cn("font-semibold tabular-nums", k.before !== null && (k.count ?? 0) < k.before ? "text-danger-ink" : "text-ink")}>
                                    {k.count ?? "—"}
                                    {k.before !== null && ` of ${k.before}`}
                                </span>
                            </li>
                        ))}
                    </ul>
                </SectionCard>
            </div>

            <SectionCard icon={PenLine} title="Signatures">
                <SignaturesCard form={form} canSign={canEdit} staffName={staffName} />
            </SectionCard>

            <Modal open={!!dialog} onClose={() => setDialog(null)} className={dialog?.kind === "photos" ? "max-w-3xl" : "max-w-lg"} title={dialog ? TITLE[dialog.kind] : ""} description={dialog?.kind === "photos" ? dialog.title : dialog ? `${dialog.item.room} — ${dialog.item.name}` : undefined}>
                {dialog?.kind === "photos" && (
                    <div className="max-h-[70vh] overflow-y-auto p-6">
                        <PhotoPanel photos={dialog.photos.map((p) => ({ ...p, url: formPhotoUrl(form.id, p.id) }))} canEdit={false} onUpload={refuse} onDelete={refuse} />
                    </div>
                )}
                {dialog?.kind === "deduction" && <DeductionForm form={form} item={dialog.item} onClose={() => setDialog(null)} />}
                {dialog?.kind === "work-order" && <WorkOrderForm form={form} item={dialog.item} onClose={() => setDialog(null)} />}
            </Modal>
        </div>
    );
}

// The panel only looks here (canEdit false)
const refuse = async () => ({ ok: false as const, error: "This form is closed" });

const damageText = (i: InspectionItem) => [`${i.room} — ${i.name}: damaged`, i.note].filter(Boolean).join(", ");

function DeductionForm({ form, item, onClose }: { form: Inspection; item: InspectionItem; onClose: () => void }) {
    const [amount, setAmount] = useState("");
    const [reason, setReason] = useState(damageText(item).slice(0, 300));
    const { pending, error, run } = useAction();
    return (
        <form
            onSubmit={(e) => {
                e.preventDefault();
                run(() => sendDeduction(form.id, item.id, { amount: Number(amount), reason }), onClose);
            }}
        >
            <div className="space-y-4 p-6">
                <Field label="Amount (QAR)" htmlFor="amount" required hint="Nothing is taken now: it is suggested when the deposit is settled, and an approver decides">
                    <input id="amount" type="number" step="0.01" min="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} className={cn(inputClass, "h-10")} />
                </Field>
                <Field label="Reason" htmlFor="reason" required>
                    <textarea id="reason" rows={3} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} className={cn(inputClass, "py-2")} />
                </Field>
            </div>
            <DialogFooter label="Send to the deposit" pending={pending} error={error} disabled={!(Number(amount) > 0) || reason.trim().length < 3} onClose={onClose} />
        </form>
    );
}

function WorkOrderForm({ form, item, onClose }: { form: Inspection; item: InspectionItem; onClose: () => void }) {
    const [v, setV] = useState({ title: `Repair ${item.name.toLowerCase()} (${item.room})`.slice(0, 150), description: `${damageText(item)} (${form.code})`, categoryId: "", priority: "MEDIUM" });
    const { pending, error, run } = useAction();
    return (
        <form
            onSubmit={(e) => {
                e.preventDefault();
                run(() => sendWorkOrder(form.id, item.id, { ...v, description: v.description || null, categoryId: v.categoryId || null }), onClose);
            }}
        >
            <div className="space-y-4 p-6">
                <Field label="Title" htmlFor="title" required>
                    <input id="title" value={v.title} maxLength={150} onChange={(e) => setV({ ...v, title: e.target.value })} className={cn(inputClass, "h-10")} />
                </Field>
                <Field label="Description" htmlFor="description">
                    <textarea id="description" rows={3} value={v.description} maxLength={4000} onChange={(e) => setV({ ...v, description: e.target.value })} className={cn(inputClass, "py-2")} />
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Category" htmlFor="categoryId">
                        <select id="categoryId" value={v.categoryId} onChange={(e) => setV({ ...v, categoryId: e.target.value })} className={cn(inputClass, "h-10")}>
                            <option value="">—</option>
                            {form.workOrderCategories.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.name}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <Field label="Priority" htmlFor="priority">
                        <select id="priority" value={v.priority} onChange={(e) => setV({ ...v, priority: e.target.value })} className={cn(inputClass, "h-10")}>
                            {PRIORITIES.map((p) => (
                                <option key={p.value} value={p.value}>
                                    {p.label}
                                </option>
                            ))}
                        </select>
                    </Field>
                </div>
            </div>
            <DialogFooter label="Create work order" pending={pending} error={error} disabled={v.title.trim().length < 3} onClose={onClose} />
        </form>
    );
}
