"use client";
/**
 * File: features/services/components/inspection-editor.tsx
 * Purpose: An OPEN move-in / move-out form (Step 43): the checklist per room (Good / Fair / Damaged + note + photos; a move-out shows the
 *          move-in condition beside it), meters with photos, keys, notes → "Save", then both signatures. Lines can be added and removed.
 *          The first signature freezes the form → the page then shows inspection-view.tsx; signing waits until everything is saved.
 *          The page gives a new "key" after a save that added lines, so every line has its id (photos need it).
 */
import { useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Camera, CheckCircle2, ClipboardCheck, Gauge, KeyRound, Loader2, PenLine, Plus, Trash2 } from "lucide-react";
import Badge from "@/components/ui/badge";
import Field, { inputClass } from "@/components/ui/form/field";
import Modal from "@/components/ui/modal";
import SectionCard from "@/components/ui/section-card";
import { cn } from "@/lib/utils";
import { deleteFormPhoto, saveInspection, uploadFormPhotos } from "../actions";
import { formPhotoUrl } from "../paths";
import { inspectionFormSchema, toInspectionPayload, toInspectionValues, type InspectionFormInput, type InspectionFormValues } from "../schema";
import { isWorse } from "../status";
import { CONDITION_LABEL, CONDITION_TONE, METER_LABEL } from "../tones";
import { CONDITIONS, type Condition, type FormPhoto, type Inspection } from "../types";
import PhotoPanel from "./photo-panel";
import SignaturesCard from "./signatures-card";

// Chosen condition = its own colour
const CHOSEN: Record<Condition, string> = { GOOD: "border-success bg-success-soft text-success-ink", FAIR: "border-warning bg-warning-soft text-warning-ink", DAMAGED: "border-danger bg-danger-soft text-danger-ink" };
const smallButton = "inline-flex h-8 items-center gap-1.5 rounded-control border border-border bg-surface px-3 text-small font-medium text-ink-2 hover:bg-bg";

type PhotosOf = { title: string; target: { itemId: string } | { meterId: string } };

export default function InspectionEditor({ form, today, staffName }: { form: Inspection; today: string; staffName: string }) {
    const out = form.kind === "MOVE_OUT";
    const [photosOf, setPhotosOf] = useState<PhotosOf | null>(null);
    const [room, setRoom] = useState(""); // new room name
    const {
        register,
        control,
        handleSubmit,
        reset,
        setError,
        formState: { errors, isSubmitting, isDirty, isSubmitSuccessful },
    } = useForm<InspectionFormInput, unknown, InspectionFormValues>({ resolver: zodResolver(inspectionFormSchema), defaultValues: toInspectionValues(form) });
    const items = useFieldArray({ control, name: "items" });
    const keys = useFieldArray({ control, name: "keys" });
    const values = useWatch({ control, name: "items" });
    const left = values.filter((i) => !i.condition).length;

    const onSubmit = async (v: InspectionFormValues) => {
        const result = await saveInspection(form.id, toInspectionPayload(v));
        if (!result.ok) return setError("root", { message: result.error });
        reset(v); // saved = nothing left to save
    };

    // Saved facts of a line (photos, the move-in condition)
    const savedItem = (id: string) => form.items.find((i) => i.id === id);
    const photosButton = (photos: FormPhoto[], target: PhotosOf["target"], title: string) => (
        <button type="button" onClick={() => setPhotosOf({ title, target })} className={smallButton}>
            <Camera className="size-3.5" /> {photos.length ? `${photos.length} photo(s)` : "Photos"}
        </button>
    );
    const shownPhotos = !photosOf ? [] : "itemId" in photosOf.target ? (savedItem(photosOf.target.itemId)?.photos ?? []) : (form.meters.find((m) => "meterId" in photosOf.target && m.id === photosOf.target.meterId)?.photos ?? []);

    const rooms = [...new Set(values.map((i) => i.room))];

    return (
        <div className="space-y-6">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                <div className="space-y-6">
                    {/* ---------- Checklist ---------- */}
                    <SectionCard icon={ClipboardCheck} title="Checklist" description={left ? `${left} of ${values.length} items still to check` : "Everything is checked"}>
                        <div className="space-y-6">
                            <Field label="Inspection date" htmlFor="inspectedOn" required error={errors.inspectedOn?.message}>
                                <input id="inspectedOn" type="date" max={today} {...register("inspectedOn")} className={cn(inputClass, "h-10 sm:w-60")} />
                            </Field>

                            {rooms.map((name) => (
                                <section key={name}>
                                    <h3 className="mb-2 font-semibold text-primary-700">{name}</h3>
                                    <ul className="divide-y divide-border rounded-control border border-border">
                                        {items.fields.map((f, n) => {
                                            if (values[n]?.room !== name) return null;
                                            const saved = savedItem(f.itemId);
                                            const before = saved?.before;
                                            const condition = values[n].condition;
                                            return (
                                                <li key={f.id} className="space-y-2 p-3">
                                                    <div className="flex flex-wrap items-center gap-3">
                                                        <input aria-label="Item" {...register(`items.${n}.name`)} aria-invalid={!!errors.items?.[n]?.name} className={cn(inputClass, "h-9 min-w-40 flex-1")} />
                                                        {before?.condition && (
                                                            <span className="flex items-center gap-1.5 text-caption text-ink-3" title={before.note ?? undefined}>
                                                                Move-in <Badge tone={CONDITION_TONE[before.condition]}>{CONDITION_LABEL[before.condition]}</Badge>
                                                            </span>
                                                        )}
                                                        {/* Condition: three radio buttons */}
                                                        <div role="radiogroup" aria-label={`Condition of ${values[n].name}`} className="flex gap-1.5">
                                                            {CONDITIONS.map((c) => (
                                                                <label key={c} className={cn("cursor-pointer rounded-control border px-3 py-1.5 text-small font-medium has-focus-visible:ring-3 has-focus-visible:ring-primary-100", condition === c ? CHOSEN[c] : "border-border bg-surface text-ink-2")}>
                                                                    <input type="radio" value={c} {...register(`items.${n}.condition`)} className="sr-only" />
                                                                    {CONDITION_LABEL[c]}
                                                                </label>
                                                            ))}
                                                        </div>
                                                        {saved && photosButton(saved.photos, { itemId: saved.id }, `${name} — ${saved.name}`)}
                                                        <button type="button" onClick={() => items.remove(n)} aria-label={`Remove ${values[n].name}`} className="rounded-control p-2 text-ink-3 hover:bg-bg">
                                                            <Trash2 className="size-4" />
                                                        </button>
                                                    </div>
                                                    <input aria-label={`Note on ${values[n].name}`} placeholder="Note" {...register(`items.${n}.note`)} className={cn(inputClass, "h-9")} />
                                                    {out && isWorse(before?.condition, condition) && <p className="text-caption font-medium text-danger-ink">Worse than at the move-in{before?.note && ` (then: ${before.note})`}</p>}
                                                    {errors.items?.[n]?.name && <p className="text-caption text-danger-ink">{errors.items[n].name.message}</p>}
                                                </li>
                                            );
                                        })}
                                    </ul>
                                    <button type="button" onClick={() => items.insert(values.findLastIndex((i) => i.room === name) + 1, { itemId: "", room: name, name: "", condition: null, note: "" })} className={cn(smallButton, "mt-2")}>
                                        <Plus className="size-3.5" /> Add item
                                    </button>
                                </section>
                            ))}
                            {errors.items?.message && <p className="text-small text-danger">{errors.items.message}</p>}

                            <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                                <input aria-label="New room" placeholder="Another room, e.g. Balcony" value={room} maxLength={60} onChange={(e) => setRoom(e.target.value)} className={cn(inputClass, "h-9 w-64")} />
                                <button
                                    type="button"
                                    disabled={!room.trim() || rooms.includes(room.trim())}
                                    onClick={() => {
                                        items.append({ itemId: "", room: room.trim(), name: "", condition: null, note: "" });
                                        setRoom("");
                                    }}
                                    className={cn(smallButton, "h-9 disabled:opacity-60")}
                                >
                                    <Plus className="size-3.5" /> Add room
                                </button>
                            </div>
                        </div>
                    </SectionCard>

                    <div className="grid gap-6 lg:grid-cols-2">
                        {/* ---------- Meters ---------- */}
                        <SectionCard icon={Gauge} title="Meter readings">
                            <div className="space-y-5">
                                {form.meters.map((m, n) => (
                                    <div key={m.id} className="space-y-2">
                                        <p className="font-medium text-ink">
                                            {METER_LABEL[m.type]}
                                            {m.before !== null && <span className="ms-2 text-caption font-normal text-ink-3">Move-in: {m.before}</span>}
                                        </p>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <input aria-label={`${METER_LABEL[m.type]} reading`} type="number" step="0.001" placeholder="Reading" {...register(`meters.${n}.reading`, { valueAsNumber: true })} aria-invalid={!!errors.meters?.[n]?.reading} className={cn(inputClass, "h-9 w-36")} />
                                            <input aria-label={`${METER_LABEL[m.type]} number`} placeholder="Meter number" {...register(`meters.${n}.meterNumber`)} className={cn(inputClass, "h-9 w-36")} />
                                            {photosButton(m.photos, { meterId: m.id }, METER_LABEL[m.type])}
                                        </div>
                                        {errors.meters?.[n]?.reading && <p className="text-caption text-danger-ink">{errors.meters[n].reading.message}</p>}
                                    </div>
                                ))}
                            </div>
                        </SectionCard>

                        {/* ---------- Keys ---------- */}
                        <SectionCard icon={KeyRound} title={out ? "Keys and cards given back" : "Keys and cards handed over"}>
                            <div className="space-y-2">
                                {keys.fields.map((f, n) => {
                                    const before = form.keys.find((k) => k.name === f.name)?.before;
                                    return (
                                        <div key={f.id} className="flex items-center gap-2">
                                            <input aria-label="Key or card" {...register(`keys.${n}.name`)} aria-invalid={!!errors.keys?.[n]?.name} className={cn(inputClass, "h-9 flex-1")} />
                                            {before !== null && before !== undefined && <span className="text-caption whitespace-nowrap text-ink-3">of {before}</span>}
                                            <input aria-label="How many" type="number" min={0} placeholder="0" {...register(`keys.${n}.count`, { valueAsNumber: true })} aria-invalid={!!errors.keys?.[n]?.count} className={cn(inputClass, "h-9 w-20")} />
                                            <button type="button" onClick={() => keys.remove(n)} aria-label={`Remove ${f.name}`} className="rounded-control p-2 text-ink-3 hover:bg-bg">
                                                <Trash2 className="size-4" />
                                            </button>
                                        </div>
                                    );
                                })}
                                <button type="button" onClick={() => keys.append({ name: "", count: null })} className={smallButton}>
                                    <Plus className="size-3.5" /> Add key or card
                                </button>
                            </div>
                        </SectionCard>
                    </div>

                    <Field label="Notes" htmlFor="notes" error={errors.notes?.message}>
                        <textarea id="notes" rows={3} {...register("notes")} className={cn(inputClass, "py-2")} />
                    </Field>
                </div>

                {/* ---------- Save ---------- */}
                <div className="sticky bottom-0 z-10 flex items-center gap-3 rounded-card border border-border bg-surface px-5 py-3 shadow-pop">
                    <button type="submit" disabled={isSubmitting || !isDirty} className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60">
                        {isSubmitting && <Loader2 className="size-4 animate-spin" />} Save form
                    </button>
                    {errors.root ? (
                        <p role="alert" className="text-small font-medium text-danger">{errors.root.message}</p>
                    ) : isDirty ? (
                        <p className="text-small text-warning-ink">Not saved yet</p>
                    ) : (
                        isSubmitSuccessful && <p role="status" className="flex items-center gap-1.5 text-small text-success-ink"><CheckCircle2 className="size-4" /> Saved</p>
                    )}
                </div>
            </form>

            {/* ---------- Signatures ---------- */}
            <SectionCard icon={PenLine} title="Signatures" description="Both sign on this screen. When both have signed, the form is locked and the PDF is made">
                <SignaturesCard form={form} canSign blocked={isDirty ? "Save the form first" : left ? `Check every item first (${left} left)` : null} staffName={staffName} />
            </SectionCard>

            <Modal open={!!photosOf} onClose={() => setPhotosOf(null)} className="max-w-3xl" icon={Camera} title="Photos" description={photosOf?.title}>
                {photosOf && (
                    <div className="max-h-[70vh] overflow-y-auto p-6">
                        <PhotoPanel
                            photos={shownPhotos.map((p) => ({ ...p, url: formPhotoUrl(form.id, p.id) }))}
                            canEdit
                            onUpload={(files) => uploadFormPhotos(form.id, photosOf.target, files)}
                            onDelete={(photoId) => deleteFormPhoto(form.id, photoId)}
                        />
                    </div>
                )}
            </Modal>
        </div>
    );
}
