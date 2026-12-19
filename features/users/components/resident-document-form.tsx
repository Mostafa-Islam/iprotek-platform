"use client";
/**
 * File: features/users/components/resident-document-form.tsx
 * Purpose: One form for uploading a resident document and for editing its details (Step 34): kind, title, issue /
 *          expiry dates, the stay it belongs to, and the file (upload only — one PDF or photo, 10 MB).
 *          For a tenant's lease contract it compares the contract dates with the resident's lease (leaseSuggestion) and
 *          offers "Update the resident's lease dates": ticked only when the resident has no lease yet, unticked when the
 *          dates differ, hidden when they match. Nothing is overwritten without that tick (the API needs applyLease).
 */
import { useEffect, useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarRange, Loader2, Upload } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import FileDrop from "@/components/ui/form/file-drop";
import { formatDate } from "@/lib/format";
import { acceptFor, uploadProblem } from "@/lib/upload-checks";
import { cn } from "@/lib/utils";
import { updateResidentDocument, uploadResidentDocument } from "../actions";
import { leaseSuggestion } from "../lease";
import { residentDocumentFormSchema, type ResidentDocumentFormValues } from "../schema";
import { DOCUMENT_KIND_LABEL, DOCUMENT_KINDS, EXPIRY_KINDS, MAX_RESIDENT_DOCUMENT_MB, MAX_RESIDENT_DOCUMENTS, type ResidentDocument, type ResidentStay } from "../types";

// What the form needs to know about the resident
export type DocumentResident = { id: string; isTenant: boolean; leaseStart?: string; leaseEnd?: string; stays: ResidentStay[] };

type ResidentDocumentFormProps = {
    resident: DocumentResident;
    document?: ResidentDocument; // given → edit the details (no file)
    already: number; // documents the resident has (count limit)
    onCancel: () => void;
    onSaved: () => void;
};

export default function ResidentDocumentForm({ resident, document, already, onCancel, onSaved }: ResidentDocumentFormProps) {
    const [files, setFiles] = useState<File[]>([]);
    const [fileError, setFileError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    const {
        register,
        handleSubmit,
        control,
        setValue,
        setError,
        formState: { errors },
    } = useForm<ResidentDocumentFormValues>({
        resolver: zodResolver(residentDocumentFormSchema),
        mode: "onTouched",
        defaultValues: {
            kind: document?.kind ?? "QID",
            title: document?.title ?? "",
            issueDate: document?.issueDate ?? "",
            expiryDate: document?.expiryDate ?? "",
            stayId: document?.stayId ?? "",
            applyLease: false,
        },
    });

    // Lease box: what the contract dates mean for the resident's lease (the box is ticked only to fill an empty lease)
    const [kind, issueDate, expiryDate] = useWatch({ control, name: ["kind", "issueDate", "expiryDate"] });
    const suggestion = leaseSuggestion({ isTenant: resident.isTenant, kind, issueDate, expiryDate, leaseStart: resident.leaseStart, leaseEnd: resident.leaseEnd });
    useEffect(() => {
        setValue("applyLease", suggestion === "fill");
    }, [suggestion, setValue]);

    // One file: quick browser checks (type, size, count) — the API decides by the bytes
    const choose = (next: File[]) => {
        const problem = uploadProblem(next, { kinds: ["image", "pdf"], maxMb: { image: MAX_RESIDENT_DOCUMENT_MB, pdf: MAX_RESIDENT_DOCUMENT_MB }, maxCount: MAX_RESIDENT_DOCUMENTS, already, countLabel: "documents per resident" });
        setFileError(problem);
        if (!problem) setFiles(next.slice(0, 1));
    };

    // Upload (file + details) or save the details; API errors under the form
    const onSubmit = (values: ResidentDocumentFormValues) =>
        startTransition(async () => {
            const applyLease = values.applyLease && (suggestion === "fill" || suggestion === "differs");
            const sent = { ...values, applyLease };
            let result;
            if (document) {
                result = await updateResidentDocument(resident.id, document.id, sent);
            } else {
                if (files.length === 0) return setFileError("Choose a file");
                const form = new FormData();
                form.append("file", files[0], files[0].name);
                result = await uploadResidentDocument(resident.id, form, sent);
            }
            if (!result.ok) return setError("root", { message: result.error });
            onSaved();
        });

    const expires = EXPIRY_KINDS.includes(kind);

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 p-6" noValidate>
            {/* ---------- File (upload only) ---------- */}
            {!document && (
                <div>
                    <FileDrop
                        icon={Upload}
                        title="Choose a PDF or a photo"
                        hint={`PDF, JPG, PNG or WebP up to ${MAX_RESIDENT_DOCUMENT_MB} MB · ${MAX_RESIDENT_DOCUMENTS - already} more allowed`}
                        accept={acceptFor(["image", "pdf"])}
                        value={files}
                        onChange={choose}
                        multiple={false}
                    />
                    {fileError && (
                        <p role="alert" className="mt-2 text-small text-danger">
                            {fileError}
                        </p>
                    )}
                </div>
            )}

            {/* ---------- Details ---------- */}
            <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Document type" htmlFor="kind" required error={errors.kind?.message}>
                    <select id="kind" {...register("kind")} className={cn(inputClass, "h-10")}>
                        {DOCUMENT_KINDS.map((k) => (
                            <option key={k} value={k}>
                                {DOCUMENT_KIND_LABEL[k]}
                            </option>
                        ))}
                    </select>
                </Field>
                <Field label="Title" htmlFor="title" hint="Optional, e.g. “QID (renewed)”" error={errors.title?.message}>
                    <input id="title" {...register("title")} className={cn(inputClass, "h-10")} />
                </Field>
                <Field label="Issue date" htmlFor="issueDate" hint={kind === "LEASE_CONTRACT" ? "Contract start" : undefined} error={errors.issueDate?.message}>
                    <input id="issueDate" type="date" {...register("issueDate")} className={cn(inputClass, "h-10")} />
                </Field>
                <Field
                    label="Expiry date"
                    htmlFor="expiryDate"
                    hint={expires ? "Shows “expiring” 30 days before" : "No expiry alerts for this type"}
                    error={errors.expiryDate?.message}
                >
                    <input id="expiryDate" type="date" {...register("expiryDate")} className={cn(inputClass, "h-10")} />
                </Field>
                {resident.stays.length > 0 && (
                    <Field label="Belongs to stay" htmlFor="stayId" hint={kind === "LEASE_CONTRACT" && !document ? "Empty = the current stay" : undefined} className="sm:col-span-2">
                        <select id="stayId" {...register("stayId")} className={cn(inputClass, "h-10")}>
                            <option value="">Not linked</option>
                            {resident.stays.map((s) => (
                                <option key={s.id} value={s.id}>
                                    {s.unitNumber} · {formatDate(s.movedInOn)} – {s.movedOutOn ? formatDate(s.movedOutOn) : "now"}
                                </option>
                            ))}
                        </select>
                    </Field>
                )}
            </div>

            {/* ---------- Lease dates (tenant + lease contract with both dates) ---------- */}
            {(suggestion === "fill" || suggestion === "differs") && (
                <div className="rounded-control border border-primary-100 bg-primary-50 p-4 text-small">
                    <p className="flex items-center gap-2 font-medium text-ink">
                        <CalendarRange className="size-4 text-primary-600" />
                        Lease dates
                    </p>
                    <p className="mt-1 text-ink-2">
                        Resident&apos;s lease: {resident.leaseStart ? formatDate(resident.leaseStart) : "—"} → {resident.leaseEnd ? formatDate(resident.leaseEnd) : "—"} · Contract:{" "}
                        {formatDate(issueDate)} → {formatDate(expiryDate)}
                    </p>
                    <label className="mt-3 flex items-center gap-2 font-medium text-ink">
                        <input type="checkbox" {...register("applyLease")} className="size-4 accent-primary-600" />
                        Update the resident&apos;s lease dates to the contract dates
                    </label>
                </div>
            )}
            {suggestion === "same" && <p className="text-small text-success-ink">The resident&apos;s lease dates already match this contract.</p>}

            {/* ---------- Footer ---------- */}
            {errors.root && (
                <p role="alert" className="text-small text-danger">
                    {errors.root.message}
                </p>
            )}
            <div className="flex justify-end gap-2">
                <button type="button" onClick={onCancel} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                    Cancel
                </button>
                <button
                    key={document ? "save" : "upload"}
                    type="submit"
                    disabled={pending}
                    className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60"
                >
                    {pending && <Loader2 className="size-4 animate-spin" />}
                    {document ? "Save Changes" : "Upload Document"}
                </button>
            </div>
        </form>
    );
}
