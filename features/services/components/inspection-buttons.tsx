"use client";
/**
 * File: features/services/components/inspection-buttons.tsx
 * Purpose: Header buttons of the forms pages (Step 43): "New form" (by hand, e.g. before a move-out; the moves make theirs by themselves) ·
 *          on one form: the PDF (open / download), "Close without the resident" (after the staff signature, reason) and "Cancel form"
 *          (inspections.approve).
 */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Ban, Download, FileText, Plus, UserX } from "lucide-react";
import DialogFooter from "@/components/ui/dialog-footer";
import Field, { inputClass } from "@/components/ui/form/field";
import Modal from "@/components/ui/modal";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import { cancelInspection, closeUnsigned, createInspection } from "../actions";
import { formPdfUrl } from "../paths";
import { KIND_LABEL } from "../tones";
import { INSPECTION_KINDS, type Inspection, type InspectionKind, type InspectionStay } from "../types";

const button = "inline-flex h-9 items-center gap-2 rounded-control border border-border bg-surface px-4 text-small font-medium text-ink-2 hover:bg-bg";

// ---------- List page ----------

export function NewInspectionButton({ stays }: { stays: InspectionStay[] }) {
    const [open, setOpen] = useState(false);
    return (
        <>
            <button type="button" onClick={() => setOpen(true)} className="inline-flex h-9 items-center gap-2 rounded-control bg-primary-600 px-4 font-medium text-white hover:bg-primary-700">
                <Plus className="size-4" /> New form
            </button>
            <Modal open={open} onClose={() => setOpen(false)} className="max-w-lg" icon={FileText} title="New form" description="Moves make their form by themselves — use this to prepare one earlier">
                {open && <NewForm stays={stays} onClose={() => setOpen(false)} />}
            </Modal>
        </>
    );
}

function NewForm({ stays, onClose }: { stays: InspectionStay[]; onClose: () => void }) {
    const router = useRouter();
    const [kind, setKind] = useState<InspectionKind>("MOVE_OUT");
    const [stayId, setStayId] = useState("");
    const { pending, error, run } = useAction();
    return (
        <form
            onSubmit={(e) => {
                e.preventDefault();
                run(() => createInspection(stayId, kind), (f) => router.push(`/inspections/${f.id}`));
            }}
        >
            <div className="space-y-4 p-6">
                <Field label="Form" htmlFor="kind">
                    <select id="kind" value={kind} onChange={(e) => (setKind(e.target.value as InspectionKind), setStayId(""))} className={cn(inputClass, "h-10")}>
                        {INSPECTION_KINDS.map((k) => (
                            <option key={k} value={k}>
                                {KIND_LABEL[k]}
                            </option>
                        ))}
                    </select>
                </Field>
                <Field label="Resident" htmlFor="stayId" required hint="Unit owners and master tenants who don't have this form yet">
                    <select id="stayId" value={stayId} onChange={(e) => setStayId(e.target.value)} className={cn(inputClass, "h-10")}>
                        <option value="">Choose…</option>
                        {stays
                            .filter((s) => !s.has.includes(kind))
                            .map((s) => (
                                <option key={s.id} value={s.id}>
                                    {s.unitNumber} — {s.residentName} ({s.buildingName})
                                </option>
                            ))}
                    </select>
                </Field>
            </div>
            <DialogFooter label="Create form" pending={pending} error={error} disabled={!stayId} onClose={onClose} />
        </form>
    );
}

// ---------- One form ----------

const STEP = {
    unsigned: { title: "Close without the resident", hint: "Shown on the form and the PDF, e.g. the tenant left the country", min: 10, run: closeUnsigned },
    cancel: { title: "Cancel form", hint: "e.g. the move-out did not happen. A new form can be made for this resident", min: 3, run: cancelInspection },
} as const;

export function InspectionHeaderButtons({ form, canApprove }: { form: Inspection; canApprove: boolean }) {
    const [step, setStep] = useState<keyof typeof STEP | null>(null);
    const signedBy = form.signatures.map((s) => s.party);
    const decide = canApprove && form.status === "OPEN";

    return (
        <div className="flex flex-wrap gap-2">
            {form.hasPdf && (
                <>
                    <a href={formPdfUrl(form.id)} target="_blank" rel="noreferrer" className={button}>
                        <FileText className="size-4" /> Open PDF
                    </a>
                    <a href={`${formPdfUrl(form.id)}?download=1`} className={button}>
                        <Download className="size-4" /> Download
                    </a>
                </>
            )}
            {decide && signedBy.includes("STAFF") && !signedBy.includes("RESIDENT") && (
                <button type="button" onClick={() => setStep("unsigned")} className={button}>
                    <UserX className="size-4" /> {STEP.unsigned.title}
                </button>
            )}
            {decide && (
                <button type="button" onClick={() => setStep("cancel")} className={cn(button, "text-danger-ink")}>
                    <Ban className="size-4" /> {STEP.cancel.title}
                </button>
            )}
            <Modal open={!!step} onClose={() => setStep(null)} className="max-w-lg" title={step ? STEP[step].title : ""} description={`${form.code} · ${form.residentName}`}>
                {step && <ReasonForm id={form.id} step={step} onClose={() => setStep(null)} />}
            </Modal>
        </div>
    );
}

function ReasonForm({ id, step, onClose }: { id: string; step: keyof typeof STEP; onClose: () => void }) {
    const [reason, setReason] = useState("");
    const { pending, error, run } = useAction();
    const s = STEP[step];
    return (
        <form
            onSubmit={(e) => {
                e.preventDefault();
                run(() => s.run(id, reason.trim()), onClose);
            }}
        >
            <div className="p-6">
                <Field label="Reason" htmlFor="reason" required hint={s.hint}>
                    <textarea id="reason" rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} className={cn(inputClass, "py-2")} />
                </Field>
            </div>
            <DialogFooter label={s.title} danger={step === "cancel"} pending={pending} error={error} disabled={reason.trim().length < s.min} onClose={onClose} />
        </form>
    );
}
