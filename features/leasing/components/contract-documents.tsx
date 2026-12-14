"use client";
/**
 * File: features/leasing/components/contract-documents.tsx
 * Purpose: The contract's files (Step 38b-2) — PERSONAL DATA (signed contracts, ID copies): shown only with
 *          contract-documents.view (the page hides the card otherwise). A list WITHOUT thumbnails (every open is an audit
 *          row), Open / Download through the no-store proxy (lib/file-proxy.ts), "Add document" (kind + title + ONE PDF or
 *          photo, 10 MB) and Delete with contract-documents.edit. The API checks the bytes, the size and the count again.
 */
import { useState, useTransition } from "react";
import { Download, ExternalLink, FileText, Loader2, Plus, Trash2, Upload } from "lucide-react";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import FormattedDate from "@/components/ui/formatted-date";
import FileDrop from "@/components/ui/form/file-drop";
import Field, { inputClass } from "@/components/ui/form/field";
import Modal from "@/components/ui/modal";
import { acceptFor, formatFileSize, uploadProblem } from "@/lib/upload-checks";
import { cn } from "@/lib/utils";
import { deleteContractDocument, uploadContractDocument } from "../actions";
import { contractDocumentUrl } from "../paths";
import { DOCUMENT_KIND_LABEL, DOCUMENT_KIND_OPTIONS } from "../tones";
import { MAX_CONTRACT_DOCUMENT_BYTES, MAX_CONTRACT_DOCUMENTS, type ContractDocument, type ContractDocumentKind } from "../types";

type ContractDocumentsProps = { contractId: string; documents: ContractDocument[]; canEdit: boolean };

export default function ContractDocuments({ contractId, documents, canEdit }: ContractDocumentsProps) {
    const [adding, setAdding] = useState(false);
    const [removing, setRemoving] = useState<ContractDocument | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    const remove = () =>
        startTransition(async () => {
            if (!removing) return;
            const result = await deleteContractDocument(contractId, removing.id);
            if (!result.ok) return setError(result.error);
            setRemoving(null);
        });

    return (
        <div className="space-y-3">
            {canEdit && documents.length < MAX_CONTRACT_DOCUMENTS && (
                <button type="button" onClick={() => setAdding(true)} className="inline-flex h-9 items-center gap-2 rounded-control border border-border bg-surface px-4 text-small font-medium text-ink-2 hover:bg-bg">
                    <Plus className="size-4" />
                    Add document
                </button>
            )}

            {documents.length === 0 ? (
                <p className="text-small text-ink-3">No documents yet — add the signed contract and the registration certificate.</p>
            ) : (
                <ul className="divide-y divide-border">
                    {documents.map((d) => (
                        <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                            <div className="flex min-w-0 items-start gap-3">
                                <FileText className="mt-0.5 size-5 shrink-0 text-ink-3" />
                                <div className="min-w-0">
                                    <p className="font-medium text-ink">
                                        {DOCUMENT_KIND_LABEL[d.kind]}
                                        {d.title && <span className="text-ink-2"> · {d.title}</span>}
                                    </p>
                                    <p className="truncate text-caption text-ink-3">
                                        {d.fileName} · {formatFileSize(d.size)} · {d.uploadedByName}, <FormattedDate value={d.createdAt} />
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-1">
                                <a href={contractDocumentUrl(contractId, d.id)} target="_blank" rel="noopener noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded-control px-2 text-caption font-medium text-primary-600 hover:bg-primary-50">
                                    <ExternalLink className="size-3.5" />
                                    Open
                                </a>
                                <a href={contractDocumentUrl(contractId, d.id, true)} className="inline-flex h-8 items-center gap-1.5 rounded-control px-2 text-caption font-medium text-ink-2 hover:bg-bg">
                                    <Download className="size-3.5" />
                                    Download
                                </a>
                                {canEdit && (
                                    <button type="button" aria-label={`Delete ${d.fileName}`} onClick={() => setRemoving(d)} className="grid size-8 place-items-center rounded-control text-ink-3 hover:bg-danger-soft hover:text-danger-ink">
                                        <Trash2 className="size-4" />
                                    </button>
                                )}
                            </div>
                        </li>
                    ))}
                </ul>
            )}
            <p className="text-caption text-ink-3">Every open or download is written to the audit log.</p>

            {adding && (
                <Modal open onClose={() => setAdding(false)} className="max-w-lg" icon={Upload} title="Add document">
                    <UploadForm contractId={contractId} already={documents.length} onClose={() => setAdding(false)} />
                </Modal>
            )}
            <ConfirmDialog
                open={!!removing}
                title="Delete document?"
                message={removing ? `${DOCUMENT_KIND_LABEL[removing.kind]} “${removing.fileName}” will be deleted.` : ""}
                confirmLabel="Delete"
                pending={pending}
                error={error}
                onConfirm={remove}
                onClose={() => {
                    setRemoving(null);
                    setError(null);
                }}
            />
        </div>
    );
}

// ONE file + kind + title (the browser check is a convenience — the API checks the bytes)
function UploadForm({ contractId, already, onClose }: { contractId: string; already: number; onClose: () => void }) {
    const [files, setFiles] = useState<File[]>([]);
    const [kind, setKind] = useState<ContractDocumentKind>("SIGNED_CONTRACT");
    const [title, setTitle] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();
    const maxMb = MAX_CONTRACT_DOCUMENT_BYTES / 1024 / 1024;

    const pick = (next: File[]) => {
        setFiles(next);
        setError(uploadProblem(next, { kinds: ["image", "pdf"], maxMb: { image: maxMb, pdf: maxMb }, maxCount: MAX_CONTRACT_DOCUMENTS, already, countLabel: "documents per contract" }));
    };

    const submit = () =>
        startTransition(async () => {
            if (!files.length) return setError("Choose a file");
            const form = new FormData();
            form.append("file", files[0], files[0].name);
            form.append("kind", kind);
            form.append("title", title);
            const result = await uploadContractDocument(contractId, form);
            if (!result.ok) return setError(result.error);
            onClose();
        });

    return (
        <div className="flex flex-col">
            <div className="space-y-4 p-6">
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Kind" htmlFor="kind" required>
                        <select id="kind" value={kind} onChange={(e) => setKind(e.target.value as ContractDocumentKind)} className={cn(inputClass, "h-10")}>
                            {DOCUMENT_KIND_OPTIONS.map((o) => (
                                <option key={o.value} value={o.value}>
                                    {o.label}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <Field label="Title" htmlFor="title" hint="Optional">
                        <input id="title" value={title} maxLength={150} onChange={(e) => setTitle(e.target.value)} className={cn(inputClass, "h-10")} />
                    </Field>
                </div>
                <FileDrop icon={Upload} title="Choose the file" hint={`PDF, JPG, PNG or WebP — at most ${maxMb} MB`} accept={acceptFor(["image", "pdf"])} value={files} onChange={pick} multiple={false} />
            </div>

            {/* ---------- Footer ---------- */}
            <div className="flex items-center justify-end gap-2 border-t border-border bg-bg/60 px-6 py-4">
                {error && <p role="alert" className="me-auto text-small font-medium text-danger">{error}</p>}
                <button type="button" onClick={onClose} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                    Cancel
                </button>
                <button type="button" onClick={submit} disabled={pending || !files.length || !!error} className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60">
                    {pending && <Loader2 className="size-4 animate-spin" />}
                    Upload
                </button>
            </div>
        </div>
    );
}
