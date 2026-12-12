"use client";
/**
 * File: features/maintenance/defects/components/defect-step-dialogs.tsx
 * Purpose: The dialog bodies of the defect flow (opened by DefectActions inside a Modal):
 *          - AssessForm: eligible or not, the DLP period (the rule's matches first), a reason — required (≥ 10 characters)
 *            when the decision is an override of the rule (isOverride = the API's rule); the API writes it in the audit log
 *          - SendForm: fix-by date (default today + the severity's days, setting "defects") + note
 *          - InspectionForm: date, attendees, contractor representative, findings, agreed action (rectify / not liable —
 *            the second only with defects.approve), new fix-by date, photos (kind "Inspection")
 *          - NoteForm: "Rectified" (+ photos, kind "Rectified") and "Verify & close"
 *          - ReopenForm (what is still wrong + new date) · CancelForm (reason)
 *          - ConvertForm: the Add Work Order form pre-filled from the defect; from the contractor's statuses it is a
 *            back-charge and needs a reason (≥ 10 characters)
 *          Every form shows the API's error in its footer; the API decides (flow, dates, permissions).
 */
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Camera, Loader2, ShieldCheck, ShieldX } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import FileDrop from "@/components/ui/form/file-drop";
import TagInput from "@/components/ui/form/tag-input";
import { formatDate } from "@/lib/format";
import { acceptFor, uploadProblem } from "@/lib/upload-checks";
import { cn } from "@/lib/utils";
import WorkOrderForm from "../../work-orders/components/work-order-form";
import type { WorkOrderFormOptions } from "../../work-orders/types";
import { addDefectInspection, assessDefect, cancelDefect, closeDefect, convertDefect, rectifyDefect, reopenDefect, sendDefect } from "../actions";
import { workOrderValuesFromDefect } from "../payload";
import {
    assessFormSchema,
    cancelFormSchema,
    inspectionFormSchema,
    noteFormSchema,
    reopenFormSchema,
    sendFormSchema,
    type AssessFormValues,
    type CancelFormValues,
    type InspectionFormValues,
    type NoteFormValues,
    type ReopenFormValues,
    type SendFormValues,
} from "../schema";
import { isBackCharge, isOverride } from "../status";
import { MAX_DEFECT_PHOTO_MB, MAX_DEFECT_PHOTOS, OVERRIDE_REASON_MIN, type DefectDetail } from "../types";

type Done = { onCancel: () => void; onDone: (message: string) => void };

// ---------- Shared bits ----------

// Footer: API error + Back + the main button
function Footer({ error, pending, label, danger, onCancel }: { error?: string; pending: boolean; label: string; danger?: boolean; onCancel: () => void }) {
    return (
        <div className="flex items-center justify-end gap-2 border-t border-border bg-bg/60 px-6 py-4">
            {error && <p role="alert" className="me-auto text-small font-medium text-danger">{error}</p>}
            <button type="button" onClick={onCancel} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                Back
            </button>
            <button
                type="submit"
                disabled={pending}
                className={cn("inline-flex h-10 items-center gap-2 rounded-control px-5 font-medium text-white disabled:opacity-60", danger ? "bg-danger hover:opacity-90" : "bg-primary-600 hover:bg-primary-700")}
            >
                {pending && <Loader2 className="size-4 animate-spin" />}
                {label}
            </button>
        </div>
    );
}

// Optional photos of a step (quick checks; the API decides by the bytes)
function PhotoPicker({ already, files, onChange, title }: { already: number; files: File[]; onChange: (files: File[]) => void; title: string }) {
    const [problem, setProblem] = useState<string | null>(null);
    const left = MAX_DEFECT_PHOTOS - already;
    const choose = (next: File[]) => {
        const p = uploadProblem(next, { kinds: ["image"], maxMb: { image: MAX_DEFECT_PHOTO_MB }, maxCount: MAX_DEFECT_PHOTOS, already, countLabel: "photos per defect" });
        setProblem(p);
        if (!p) onChange(next);
    };
    if (left <= 0) return <p className="text-caption text-ink-3">This defect already has {MAX_DEFECT_PHOTOS} photos.</p>;
    return (
        <div className="space-y-1">
            <FileDrop icon={Camera} title={title} hint={`JPG, PNG or WebP · ${MAX_DEFECT_PHOTO_MB} MB each · ${left} more allowed`} accept={acceptFor(["image"])} value={files} onChange={choose} />
            {problem && <p className="text-caption text-danger-ink">{problem}</p>}
        </div>
    );
}

const photoForm = (files: File[]) => {
    const form = new FormData();
    files.forEach((f) => form.append("photos", f, f.name));
    return form;
};

// ---------- Assess ----------

export function AssessForm({ defect, onCancel, onDone }: { defect: DefectDetail } & Done) {
    const check = defect.eligibilityCheck!;
    // The rule's matches first, then the building's other periods (an override)
    const periods = [...check.periods].sort((a, b) => Number(check.matchingIds.includes(b.id)) - Number(check.matchingIds.includes(a.id)));
    const {
        register,
        control,
        handleSubmit,
        setValue,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<AssessFormValues>({
        resolver: zodResolver(assessFormSchema),
        defaultValues: { eligible: check.eligible ? "yes" : "no", dlpPeriodId: check.matchingIds[0] ?? "", reason: "" },
    });
    const [eligible, dlpPeriodId] = useWatch({ control, name: ["eligible", "dlpPeriodId"] });
    const yes = eligible === "yes";
    const override = isOverride(check, yes, dlpPeriodId);

    const onSubmit = async (v: AssessFormValues) => {
        if (yes && !v.dlpPeriodId) return setError("dlpPeriodId", { message: "Choose the DLP period it is claimed under" });
        if (override && v.reason.length < OVERRIDE_REASON_MIN) return setError("reason", { message: `Give the reason for the override (at least ${OVERRIDE_REASON_MIN} characters)` });
        const result = await assessDefect(defect.id, { eligible: yes, dlpPeriodId: yes ? v.dlpPeriodId : null, reason: v.reason || null });
        if (!result.ok) return setError("root", { message: result.error });
        onDone(yes ? `${defect.defectNumber} is eligible under the DLP` : `${defect.defectNumber} is not eligible`);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col">
            <div className="space-y-4 p-6">
                {/* What the rule says now */}
                <div className={cn("flex items-start gap-2 rounded-control border px-3 py-2 text-small", check.eligible ? "border-success-line bg-success-soft text-success-ink" : "border-warning-line bg-warning-soft text-warning-ink")}>
                    {check.eligible ? <ShieldCheck className="mt-0.5 size-4 shrink-0" /> : <ShieldX className="mt-0.5 size-4 shrink-0" />}
                    <span>
                        DLP rule: {check.reason}
                        <span className="block text-caption opacity-80">Reported on {formatDate(defect.reportedOn)}. Exclusions like misuse or wear and tear are your decision.</span>
                    </span>
                </div>

                <div role="radiogroup" aria-label="Decision" className="grid grid-cols-2 gap-2">
                    {(["yes", "no"] as const).map((v) => (
                        <button
                            key={v}
                            type="button"
                            role="radio"
                            aria-checked={eligible === v}
                            onClick={() => setValue("eligible", v)}
                            className={cn("h-10 rounded-control border font-medium", eligible === v ? "border-primary-500 bg-primary-50 text-primary-700" : "border-border bg-surface text-ink-2 hover:bg-bg")}
                        >
                            {v === "yes" ? "Eligible — contractor fixes it" : "Not eligible — we fix it"}
                        </button>
                    ))}
                </div>

                {yes && (
                    <Field label="DLP period" htmlFor="dlpPeriodId" required error={errors.dlpPeriodId?.message}>
                        <select id="dlpPeriodId" {...register("dlpPeriodId")} className={cn(inputClass, "h-10")}>
                            <option value="">Choose the period</option>
                            {periods.map((p) => (
                                <option key={p.id} value={p.id}>
                                    {p.code} · {p.vendorName} · until {formatDate(p.endDate)}
                                    {p.status === "CLOSED" ? " (closed)" : ""}
                                    {check.matchingIds.includes(p.id) ? " ✓ matches" : ""}
                                </option>
                            ))}
                        </select>
                    </Field>
                )}

                <Field
                    label={override ? "Reason for the override" : "Reason (optional)"}
                    htmlFor="reason"
                    required={override}
                    error={errors.reason?.message}
                    hint={override ? "Goes against the DLP rule — saved in the audit log" : yes ? undefined : "Shown on the defect (empty = the rule's reason)"}
                >
                    <textarea id="reason" rows={3} {...register("reason")} className={cn(inputClass, "py-2")} />
                </Field>
            </div>
            <Footer error={errors.root?.message} pending={isSubmitting} label={override ? "Save Override" : "Save Decision"} onCancel={onCancel} />
        </form>
    );
}

// ---------- Send to the contractor ----------

export function SendForm({ defect, defaultTarget, today, onCancel, onDone }: { defect: DefectDetail; defaultTarget: string; today: string } & Done) {
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<SendFormValues>({ resolver: zodResolver(sendFormSchema), defaultValues: { targetDate: defaultTarget, note: "" } });

    const onSubmit = async (v: SendFormValues) => {
        const result = await sendDefect(defect.id, { targetDate: v.targetDate, note: v.note || null });
        if (!result.ok) return setError("root", { message: result.error });
        onDone(`${defect.defectNumber} sent to ${defect.dlpPeriod?.vendorName ?? "the contractor"}`);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col">
            <div className="space-y-4 p-6">
                <p className="text-small text-ink-2">
                    Contractor: <span className="font-semibold text-ink">{defect.dlpPeriod?.vendorName}</span> ({defect.dlpPeriod?.code}). Email notices come with the Email step — print the
                    defect notice from the page for now.
                </p>
                <Field label="Fix by" htmlFor="targetDate" required error={errors.targetDate?.message} hint="Default: today + the days for this severity (Settings → Defects)">
                    <input id="targetDate" type="date" min={today} {...register("targetDate")} className={cn(inputClass, "h-10")} />
                </Field>
                <Field label="Note" htmlFor="note" error={errors.note?.message}>
                    <textarea id="note" rows={3} {...register("note")} placeholder="e.g. Sent by email to the site engineer" className={cn(inputClass, "py-2")} />
                </Field>
            </div>
            <Footer error={errors.root?.message} pending={isSubmitting} label="Send to Contractor" onCancel={onCancel} />
        </form>
    );
}

// ---------- Joint inspection ----------

export function InspectionForm({ defect, today, canApprove, onCancel, onDone }: { defect: DefectDetail; today: string; canApprove: boolean } & Done) {
    const [files, setFiles] = useState<File[]>([]);
    const {
        register,
        control,
        handleSubmit,
        setValue,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<InspectionFormValues>({
        resolver: zodResolver(inspectionFormSchema),
        defaultValues: { inspectedOn: today, attendees: [], contractorRep: "", findings: "", agreedAction: "RECTIFY", targetDate: "" },
    });
    const action = useWatch({ control, name: "agreedAction" });

    const onSubmit = async (v: InspectionFormValues) => {
        const result = await addDefectInspection(
            defect.id,
            { inspectedOn: v.inspectedOn, attendees: v.attendees, contractorRep: v.contractorRep || null, findings: v.findings, agreedAction: v.agreedAction, targetDate: v.agreedAction === "RECTIFY" && v.targetDate ? v.targetDate : null },
            photoForm(files),
        );
        if (!result.ok) return setError("root", { message: result.error });
        onDone(v.agreedAction === "RECTIFY" ? "Joint inspection recorded" : `${defect.defectNumber} is not the contractor's liability`);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex max-h-[calc(90vh-80px)] flex-col">
            <div className="flex-1 space-y-4 overflow-y-auto p-6">
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Inspection date" htmlFor="inspectedOn" required error={errors.inspectedOn?.message}>
                        <input id="inspectedOn" type="date" max={today} {...register("inspectedOn")} className={cn(inputClass, "h-10")} />
                    </Field>
                    <Field label="Contractor representative" htmlFor="contractorRep" error={errors.contractorRep?.message}>
                        <input id="contractorRep" {...register("contractorRep")} placeholder="Name of the contractor's engineer" className={cn(inputClass, "h-10")} />
                    </Field>
                </div>
                <Controller
                    control={control}
                    name="attendees"
                    render={({ field }) => (
                        <Field label="Attendees" htmlFor="attendees" required error={errors.attendees?.message} hint="Type a name and press Enter (our staff, the resident…)">
                            <TagInput id="attendees" value={field.value} onChange={field.onChange} placeholder="e.g. Ahmed (IMS)" />
                        </Field>
                    )}
                />
                <Field label="Findings" htmlFor="findings" required error={errors.findings?.message}>
                    <textarea id="findings" rows={4} {...register("findings")} placeholder="What was found, the cause, what will be done" className={cn(inputClass, "py-2")} />
                </Field>

                {/* Agreed action */}
                <div role="radiogroup" aria-label="Agreed action" className="grid gap-2 sm:grid-cols-2">
                    {(["RECTIFY", "NOT_LIABLE"] as const).map((a) => (
                        <button
                            key={a}
                            type="button"
                            role="radio"
                            aria-checked={action === a}
                            disabled={a === "NOT_LIABLE" && !canApprove}
                            title={a === "NOT_LIABLE" && !canApprove ? "Needs the Defects approve permission" : undefined}
                            onClick={() => setValue("agreedAction", a)}
                            className={cn(
                                "rounded-control border px-4 py-3 text-start disabled:opacity-50",
                                action === a ? "border-primary-500 bg-primary-50" : "border-border bg-surface hover:bg-bg"
                            )}
                        >
                            <p className="font-medium text-ink">{a === "RECTIFY" ? "Contractor rectifies" : "Not the contractor's liability"}</p>
                            <p className="text-caption text-ink-3">{a === "RECTIFY" ? "Agree the repair and a date" : "Misuse, wear and tear, not a defect → not eligible"}</p>
                        </button>
                    ))}
                </div>
                {action === "RECTIFY" && (
                    <Field label="New fix-by date" htmlFor="targetDate" error={errors.targetDate?.message} hint={defect.targetDate ? `Now: ${formatDate(defect.targetDate)} — empty keeps it` : undefined}>
                        <input id="targetDate" type="date" min={today} {...register("targetDate")} className={cn(inputClass, "h-10")} />
                    </Field>
                )}
                <PhotoPicker already={defect.photos.length} files={files} onChange={setFiles} title="Inspection photos (optional)" />
            </div>
            <Footer error={errors.root?.message} pending={isSubmitting} label="Save Inspection" onCancel={onCancel} />
        </form>
    );
}

// ---------- Rectified / Verify & close ----------

export function NoteForm({ defect, kind, onCancel, onDone }: { defect: DefectDetail; kind: "rectify" | "close" } & Done) {
    const [files, setFiles] = useState<File[]>([]);
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<NoteFormValues>({ resolver: zodResolver(noteFormSchema), defaultValues: { note: "" } });

    const onSubmit = async (v: NoteFormValues) => {
        const result = kind === "rectify" ? await rectifyDefect(defect.id, v.note, photoForm(files)) : await closeDefect(defect.id, v.note);
        if (!result.ok) return setError("root", { message: result.error });
        onDone(kind === "rectify" ? `${defect.defectNumber} marked rectified — verify the work` : `${defect.defectNumber} verified and closed`);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col">
            <div className="space-y-4 p-6">
                <p className="text-small text-ink-2">
                    {kind === "rectify" ? "The contractor says the defect is fixed. Someone with approval rights then verifies the work, or reopens it." : "You checked the repair and it is done properly."}
                </p>
                <Field label="Note" htmlFor="note" error={errors.note?.message}>
                    <textarea id="note" rows={3} {...register("note")} placeholder={kind === "rectify" ? "What the contractor did" : "e.g. Checked with the resident, no more leaks"} className={cn(inputClass, "py-2")} />
                </Field>
                {kind === "rectify" && <PhotoPicker already={defect.photos.length} files={files} onChange={setFiles} title="Photos of the repair (optional)" />}
            </div>
            <Footer error={errors.root?.message} pending={isSubmitting} label={kind === "rectify" ? "Mark Rectified" : "Verify & Close"} onCancel={onCancel} />
        </form>
    );
}

// ---------- Reopen ----------

export function ReopenForm({ defect, today, defaultTarget, onCancel, onDone }: { defect: DefectDetail; today: string; defaultTarget: string } & Done) {
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<ReopenFormValues>({ resolver: zodResolver(reopenFormSchema), defaultValues: { reason: "", targetDate: defaultTarget } });

    const onSubmit = async (v: ReopenFormValues) => {
        const result = await reopenDefect(defect.id, v);
        if (!result.ok) return setError("root", { message: result.error });
        onDone(`${defect.defectNumber} reopened — back to the contractor`);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col">
            <div className="space-y-4 p-6">
                <Field label="What is still wrong?" htmlFor="reason" required error={errors.reason?.message}>
                    <textarea id="reason" rows={3} {...register("reason")} className={cn(inputClass, "py-2")} />
                </Field>
                <Field label="New fix-by date" htmlFor="targetDate" required error={errors.targetDate?.message}>
                    <input id="targetDate" type="date" min={today} {...register("targetDate")} className={cn(inputClass, "h-10")} />
                </Field>
            </div>
            <Footer error={errors.root?.message} pending={isSubmitting} label="Reopen" danger onCancel={onCancel} />
        </form>
    );
}

// ---------- Cancel ----------

export function CancelForm({ defect, onCancel, onDone }: { defect: DefectDetail } & Done) {
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<CancelFormValues>({ resolver: zodResolver(cancelFormSchema), defaultValues: { reason: "" } });

    const onSubmit = async (v: CancelFormValues) => {
        const result = await cancelDefect(defect.id, v.reason);
        if (!result.ok) return setError("root", { message: result.error });
        onDone(`${defect.defectNumber} cancelled`);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col">
            <div className="p-6">
                <Field label="Reason" htmlFor="reason" required error={errors.reason?.message} hint="e.g. Duplicate of DEF-000004, or not a defect">
                    <textarea id="reason" rows={3} {...register("reason")} className={cn(inputClass, "py-2")} />
                </Field>
            </div>
            <Footer error={errors.root?.message} pending={isSubmitting} label="Cancel Defect" danger onCancel={onCancel} />
        </form>
    );
}

// ---------- Convert to a work order (not eligible, or a back-charge) ----------

export function ConvertForm({ defect, options, onCancel, onDone }: { defect: DefectDetail; options: WorkOrderFormOptions } & Done) {
    const backCharge = isBackCharge(defect.status);
    const [reason, setReason] = useState("");
    const [reasonError, setReasonError] = useState<string | null>(null);

    return (
        <div className="flex flex-col">
            {backCharge && (
                <div className="space-y-2 border-b border-border p-6">
                    <p className="rounded-control border border-danger-line bg-danger-soft px-3 py-2 text-small text-danger-ink">
                        Back-charge: we fix it ourselves and the cost is charged to {defect.vendorName ?? "the contractor"} (e.g. from the retention).
                    </p>
                    <Field label="Reason for the back-charge" htmlFor="backChargeReason" required error={reasonError ?? undefined}>
                        <textarea
                            id="backChargeReason"
                            rows={2}
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            placeholder="e.g. Contractor missed two fix-by dates and didn't answer"
                            className={cn(inputClass, "py-2")}
                        />
                    </Field>
                </div>
            )}
            <WorkOrderForm
                options={options}
                convert={{
                    values: workOrderValuesFromDefect(defect),
                    // Made again on every render → always reads the latest reason
                    submit: async (payload) => {
                        const why = reason.trim();
                        if (backCharge && why.length < OVERRIDE_REASON_MIN) {
                            setReasonError(`Give the reason for the back-charge (at least ${OVERRIDE_REASON_MIN} characters)`);
                            return { ok: false, error: "Give the back-charge reason above" };
                        }
                        setReasonError(null);
                        return convertDefect(defect.id, payload, backCharge ? why : null);
                    },
                }}
                onCancel={onCancel}
                onSaved={(_values, woNumber) => onDone(`${woNumber ?? "Work order"} created from ${defect.defectNumber}`)}
            />
        </div>
    );
}
