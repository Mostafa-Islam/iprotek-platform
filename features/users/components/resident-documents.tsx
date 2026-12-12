"use client";
/**
 * File: features/users/components/resident-documents.tsx
 * Purpose: "Documents" tab of the resident page (Step 34): QID / passport copies, lease contracts, deeds… as a LIST
 *          without thumbnails — every open of a personal document is logged by the API (DOWNLOAD), so the tab itself
 *          never loads a file. Each row: kind + title, expiry badge (state from the API; "Replaced by a newer one" when a
 *          newer document of the kind counts), dates, stay, Open / Download, ⋯ Edit details / Delete (canEdit =
 *          resident-documents.edit; the API checks it too).
 */
import { useState, useTransition } from "react";
import { Download, ExternalLink, FileText, ImageIcon, Pencil, Trash2, Upload } from "lucide-react";
import Badge from "@/components/ui/badge";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import FormattedDate from "@/components/ui/formatted-date";
import Modal from "@/components/ui/modal";
import RowMenu from "@/components/ui/row-menu";
import { formatDate } from "@/lib/format";
import { formatFileSize } from "@/lib/upload-checks";
import { deleteResidentDocument } from "../actions";
import { residentDocumentUrl } from "../paths";
import { EXPIRY_TONE, expiryText } from "../tones";
import { DOCUMENT_KIND_LABEL, MAX_RESIDENT_DOCUMENTS, type ResidentDocument } from "../types";
import ResidentDocumentForm, { type DocumentResident } from "./resident-document-form";

type ResidentDocumentsProps = { resident: DocumentResident; documents: ResidentDocument[]; canEdit: boolean };

export default function ResidentDocuments({ resident, documents, canEdit }: ResidentDocumentsProps) {
    const [form, setForm] = useState<{ document?: ResidentDocument } | null>(null); // upload (no document) or edit
    const [confirm, setConfirm] = useState<ResidentDocument | null>(null); // document to delete
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    const remove = (doc: ResidentDocument) =>
        startTransition(async () => {
            const result = await deleteResidentDocument(resident.id, doc.id);
            if (!result.ok) return setError(result.error);
            setConfirm(null);
        });

    return (
        <div className="space-y-4">
            {/* ---------- Header: count + upload ---------- */}
            <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-small text-ink-3">
                    {documents.length} of {MAX_RESIDENT_DOCUMENTS} documents · personal data: every open is recorded in the audit log
                </p>
                {canEdit && (
                    <button
                        type="button"
                        onClick={() => setForm({})}
                        disabled={documents.length >= MAX_RESIDENT_DOCUMENTS}
                        className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60"
                    >
                        <Upload className="size-4" /> Upload document
                    </button>
                )}
            </div>

            {/* ---------- List ---------- */}
            {documents.length === 0 ? (
                <p className="rounded-control border border-dashed border-border px-4 py-8 text-center text-small text-ink-3">
                    No documents yet — QID or passport copy, lease contract, ownership deed, tenancy registration.
                </p>
            ) : (
                <ul className="divide-y divide-border rounded-card border border-border bg-surface">
                    {documents.map((d) => {
                        const isPhoto = d.mimeType.startsWith("image/");
                        const Icon = isPhoto ? ImageIcon : FileText;
                        return (
                            <li key={d.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                                <span className="grid size-9 shrink-0 place-items-center rounded-control bg-primary-50 text-primary-600">
                                    <Icon className="size-4" />
                                </span>
                                <div className="min-w-0 flex-1">
                                    <p className="flex flex-wrap items-center gap-2 font-medium text-ink">
                                        {DOCUMENT_KIND_LABEL[d.kind]}
                                        {d.title && <span className="font-normal text-ink-2">· {d.title}</span>}
                                        {/* Expiry: the API decides (newest per kind, current residents only) */}
                                        {d.superseded ? (
                                            <Badge tone="neutral">Replaced by a newer one</Badge>
                                        ) : (
                                            d.expiryState !== "none" && <Badge tone={EXPIRY_TONE[d.expiryState]}>{expiryText(d.expiryState, d.expiryDays)}</Badge>
                                        )}
                                    </p>
                                    <p className="text-caption text-ink-3">
                                        {[
                                            d.issueDate && `Issued ${formatDate(d.issueDate)}`,
                                            d.expiryDate && `Expires ${formatDate(d.expiryDate)}`,
                                            d.stay && `Stay ${d.stay.unitNumber}`,
                                        ]
                                            .filter(Boolean)
                                            .join(" · ")}
                                    </p>
                                    <p className="truncate text-caption text-ink-3">
                                        {d.fileName} · {formatFileSize(d.size)} · {d.uploadedByName} · <FormattedDate value={d.createdAt} />
                                    </p>
                                </div>
                                <a href={residentDocumentUrl(resident.id, d.id)} target="_blank" rel="noreferrer" aria-label={`Open ${d.fileName}`} className="grid size-8 place-items-center rounded-control text-ink-2 hover:bg-primary-50">
                                    <ExternalLink className="size-4" />
                                </a>
                                <a href={residentDocumentUrl(resident.id, d.id, true)} aria-label={`Download ${d.fileName}`} className="grid size-8 place-items-center rounded-control text-ink-2 hover:bg-primary-50">
                                    <Download className="size-4" />
                                </a>
                                {canEdit && (
                                    <RowMenu
                                        items={[
                                            { label: "Edit details", icon: Pencil, onSelect: () => setForm({ document: d }) },
                                            {
                                                label: "Delete",
                                                icon: Trash2,
                                                danger: true,
                                                onSelect: () => {
                                                    setError(null);
                                                    setConfirm(d);
                                                },
                                            },
                                        ]}
                                    />
                                )}
                            </li>
                        );
                    })}
                </ul>
            )}

            {/* ---------- Upload / edit form (mounts only while open) ---------- */}
            <Modal
                open={!!form}
                onClose={() => setForm(null)}
                className="max-w-2xl"
                icon={form?.document ? Pencil : Upload}
                title={form?.document ? "Edit document details" : "Upload document"}
                description={form?.document ? form.document.fileName : "One PDF or photo with its type and dates"}
            >
                {form && <ResidentDocumentForm resident={resident} document={form.document} already={documents.length} onCancel={() => setForm(null)} onSaved={() => setForm(null)} />}
            </Modal>

            <ConfirmDialog
                open={!!confirm}
                title="Delete document?"
                message={
                    <>
                        Delete {confirm ? DOCUMENT_KIND_LABEL[confirm.kind] : ""} &quot;{confirm?.fileName}&quot;? The file is removed and can&apos;t be brought back.
                    </>
                }
                confirmLabel="Delete"
                pending={pending}
                error={error}
                onConfirm={() => confirm && remove(confirm)}
                onClose={() => setConfirm(null)}
            />
        </div>
    );
}
