"use client";
/**
 * File: features/maintenance/components/asset-files.tsx
 * Purpose: "Files" tab of the asset page: photo gallery (shared PhotoGrid with the large view; ⋯ = Set as main
 *          photo / Delete) and the PDF documents list (Open, Download, Delete). "Upload files" takes photos and
 *          PDFs together — the API decides which is which by the bytes. Changes need assets.edit (canEdit);
 *          the API also checks the company and the asset's building in the user's scope.
 */
import { useState, useTransition } from "react";
import { Download, ExternalLink, FileText, ImageIcon, Loader2, Star, Trash2, Upload } from "lucide-react";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import FileDrop from "@/components/ui/form/file-drop";
import Modal from "@/components/ui/modal";
import PhotoGrid from "@/components/ui/photo-grid";
import RowMenu from "@/components/ui/row-menu";
import FormattedDate from "@/components/ui/formatted-date";
import { acceptFor, formatFileSize, uploadProblem } from "@/lib/upload-checks";
import { deleteAssetFile, setAssetMainPhoto, uploadAssetFiles } from "../actions";
import { assetFileUrl } from "../paths";
import { MAX_ASSET_DOCUMENT_MB, MAX_ASSET_FILES, MAX_ASSET_PHOTO_MB, type AssetFile } from "../types";

type AssetFilesProps = { assetId: string; files: AssetFile[]; canEdit: boolean };

export default function AssetFiles({ assetId, files, canEdit }: AssetFilesProps) {
    const [uploading, setUploading] = useState(false);
    const [confirm, setConfirm] = useState<AssetFile | null>(null); // file to delete
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    const photos = files.filter((f) => f.kind === "PHOTO");
    const documents = files.filter((f) => f.kind === "DOCUMENT");
    const byId = new Map(files.map((f) => [f.id, f]));

    // Set main runs at once (errors under the gallery); delete asks first
    const setMain = (fileId: string) =>
        startTransition(async () => {
            setError(null);
            const result = await setAssetMainPhoto(assetId, fileId);
            if (!result.ok) setError(result.error);
        });
    const remove = (file: AssetFile) =>
        startTransition(async () => {
            const result = await deleteAssetFile(assetId, file.id);
            if (!result.ok) return setError(result.error);
            setConfirm(null);
        });
    const askDelete = (file: AssetFile) => {
        setError(null);
        setConfirm(file);
    };

    return (
        <div className="space-y-6">
            {/* ---------- Header: count + upload ---------- */}
            <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-small text-ink-3">
                    {files.length} of {MAX_ASSET_FILES} files · photos (JPG, PNG, WebP) up to {MAX_ASSET_PHOTO_MB} MB, PDF documents up to {MAX_ASSET_DOCUMENT_MB} MB
                </p>
                {canEdit && (
                    <button
                        type="button"
                        onClick={() => setUploading(true)}
                        disabled={files.length >= MAX_ASSET_FILES}
                        className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60"
                    >
                        <Upload className="size-4" /> Upload files
                    </button>
                )}
            </div>

            {error && !confirm && (
                <p role="alert" className="text-small text-danger">
                    {error}
                </p>
            )}

            {/* ---------- Photos ---------- */}
            <section className="space-y-3">
                <h3 className="flex items-center gap-2 font-semibold text-ink">
                    <ImageIcon className="size-4 text-ink-3" /> Photos ({photos.length})
                    {pending && <Loader2 className="size-4 animate-spin text-ink-3" />}
                </h3>
                <PhotoGrid
                    photos={photos.map((p) => ({ id: p.id, url: assetFileUrl(assetId, p.id), fileName: p.fileName, caption: p.uploadedByName, main: p.isMain }))}
                    emptyText="No photos yet"
                    menu={(p) =>
                        canEdit
                            ? [
                                  { label: "Set as main photo", icon: Star, hidden: !!p.main, onSelect: () => setMain(p.id) },
                                  { label: "Delete", icon: Trash2, danger: true, onSelect: () => askDelete(byId.get(p.id)!) },
                              ]
                            : []
                    }
                />
            </section>

            {/* ---------- Documents ---------- */}
            <section className="space-y-3">
                <h3 className="flex items-center gap-2 font-semibold text-ink">
                    <FileText className="size-4 text-ink-3" /> Documents ({documents.length})
                </h3>
                {documents.length === 0 ? (
                    <p className="text-small text-ink-3">No documents yet — manuals, warranty cards, certificates (PDF).</p>
                ) : (
                    <ul className="divide-y divide-border rounded-control border border-border">
                        {documents.map((d) => (
                            <li key={d.id} className="flex items-center gap-3 px-4 py-3">
                                <span className="grid size-9 shrink-0 place-items-center rounded-control bg-danger-soft text-danger-ink">
                                    <FileText className="size-4" />
                                </span>
                                <div className="min-w-0 flex-1">
                                    <p className="truncate font-medium text-ink">{d.fileName}</p>
                                    <p className="text-caption text-ink-3">
                                        {formatFileSize(d.size)} · {d.uploadedByName} · <FormattedDate value={d.createdAt} />
                                    </p>
                                </div>
                                <a href={assetFileUrl(assetId, d.id)} target="_blank" rel="noreferrer" aria-label={`Open ${d.fileName}`} className="grid size-8 place-items-center rounded-control text-ink-2 hover:bg-primary-50">
                                    <ExternalLink className="size-4" />
                                </a>
                                <a href={assetFileUrl(assetId, d.id, true)} aria-label={`Download ${d.fileName}`} className="grid size-8 place-items-center rounded-control text-ink-2 hover:bg-primary-50">
                                    <Download className="size-4" />
                                </a>
                                {canEdit && <RowMenu items={[{ label: "Delete", icon: Trash2, danger: true, onSelect: () => askDelete(d) }]} />}
                            </li>
                        ))}
                    </ul>
                )}
            </section>

            {uploading && <UploadDialog assetId={assetId} already={files.length} onClose={() => setUploading(false)} />}

            <ConfirmDialog
                open={!!confirm}
                title={confirm?.kind === "DOCUMENT" ? "Delete document?" : "Delete photo?"}
                message={
                    <>
                        Delete &quot;{confirm?.fileName}&quot; from this asset?{confirm?.isMain ? " It is the main photo — the oldest photo left becomes the main one." : ""}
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

// ---------- Upload dialog: photos and PDFs together ----------

function UploadDialog({ assetId, already, onClose }: { assetId: string; already: number; onClose: () => void }) {
    const [files, setFiles] = useState<File[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    // Quick checks (count, size per kind, type, total per upload) — the API decides by the bytes
    const choose = (next: File[]) => {
        const problem = uploadProblem(next, { kinds: ["image", "pdf"], maxMb: { image: MAX_ASSET_PHOTO_MB, pdf: MAX_ASSET_DOCUMENT_MB }, maxCount: MAX_ASSET_FILES, already, countLabel: "files per asset" });
        setError(problem);
        if (!problem) setFiles(next);
    };

    const upload = () =>
        startTransition(async () => {
            const form = new FormData();
            files.forEach((f) => form.append("files", f, f.name));
            const result = await uploadAssetFiles(assetId, form);
            if (!result.ok) return setError(result.error);
            onClose();
        });

    return (
        <Modal open onClose={onClose} icon={Upload} title="Upload files" description="Photos of the asset and PDF documents (manuals, warranty cards)" className="max-w-lg">
            <div className="space-y-4 p-6">
                <FileDrop
                    icon={Upload}
                    title="Choose photos or PDFs"
                    hint={`JPG, PNG, WebP up to ${MAX_ASSET_PHOTO_MB} MB · PDF up to ${MAX_ASSET_DOCUMENT_MB} MB · ${MAX_ASSET_FILES - already} more allowed`}
                    accept={acceptFor(["image", "pdf"])}
                    value={files}
                    onChange={choose}
                />

                {error && (
                    <p role="alert" className="text-small text-danger">
                        {error}
                    </p>
                )}

                {/* ---------- Footer ---------- */}
                <div className="flex justify-end gap-2">
                    <button type="button" onClick={onClose} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={upload}
                        disabled={pending || files.length === 0}
                        className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60"
                    >
                        {pending && <Loader2 className="size-4 animate-spin" />}
                        Upload {files.length > 0 ? `${files.length} file(s)` : ""}
                    </button>
                </div>
            </div>
        </Modal>
    );
}
