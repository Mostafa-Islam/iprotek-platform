"use client";
/**
 * File: features/maintenance/defects/components/defect-photos.tsx
 * Purpose: "Photos" section of the defect page: tabs Reported / Inspection / Rectified (+ "From request" = the photos of
 *          the work request it was converted from, read-only), the shared PhotoGrid (large view), "Add photos" (kind +
 *          files) and "Delete photo" in each photo's ⋯ menu — defects.edit, while the defect isn't final (same rules as the
 *          API, which is the real lock: scope, 409 when final, magic bytes, 20 per defect).
 */
import { useState, useTransition } from "react";
import { Camera, ImagePlus, Loader2, Trash2 } from "lucide-react";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import FileDrop from "@/components/ui/form/file-drop";
import Modal from "@/components/ui/modal";
import PhotoGrid, { type GridPhoto } from "@/components/ui/photo-grid";
import SectionCard from "@/components/ui/section-card";
import Tabs, { type TabItem } from "@/components/ui/tabs";
import { acceptFor, uploadProblem } from "@/lib/upload-checks";
import { cn } from "@/lib/utils";
import type { WorkRequestPhoto } from "../../work-requests/types";
import { deleteDefectPhoto, uploadDefectPhotos } from "../actions";
import { defectPhotoUrl } from "../paths";
import { PHOTO_KIND_LABEL } from "../tones";
import { DEFECT_PHOTO_KINDS, MAX_DEFECT_PHOTO_MB, MAX_DEFECT_PHOTOS, type DefectPhoto, type DefectPhotoKind } from "../types";

type DefectPhotosProps = {
    defectId: string;
    photos: DefectPhoto[];
    request?: { requestNumber: string; photos: WorkRequestPhoto[] }; // converted from a request
    editable: boolean; // defects.edit and not final
};

export default function DefectPhotos({ defectId, photos, request, editable }: DefectPhotosProps) {
    const [adding, setAdding] = useState(false);
    const [confirm, setConfirm] = useState<GridPhoto | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    const remove = (photo: GridPhoto) =>
        startTransition(async () => {
            const result = await deleteDefectPhoto(defectId, photo.id);
            if (!result.ok) return setError(result.error);
            setConfirm(null);
        });

    // One tab per kind; the request's photos as the last tab
    const tabs: TabItem[] = DEFECT_PHOTO_KINDS.map((kind) => {
        const list = photos.filter((p) => p.kind === kind);
        return {
            id: kind,
            label: PHOTO_KIND_LABEL[kind],
            count: list.length,
            content: (
                <PhotoGrid
                    photos={list.map((p) => ({ id: p.id, url: defectPhotoUrl(defectId, p.id), fileName: p.fileName, caption: `${PHOTO_KIND_LABEL[p.kind]} · ${p.uploadedByName}` }))}
                    emptyText={`No ${PHOTO_KIND_LABEL[kind].toLowerCase()} photos`}
                    menu={(p) => [{ label: "Delete photo", icon: Trash2, danger: true, hidden: !editable, onSelect: () => (setError(null), setConfirm(p)) }]}
                />
            ),
        };
    });
    if (request && request.photos.length > 0) {
        tabs.push({
            id: "REQUEST",
            label: "From request",
            count: request.photos.length,
            content: (
                <div className="space-y-2">
                    <p className="text-caption text-ink-3">Sent with request {request.requestNumber} (read-only).</p>
                    <PhotoGrid photos={request.photos.map((p) => ({ id: p.id, url: defectPhotoUrl(defectId, p.id), fileName: p.fileName, caption: "From request" }))} />
                </div>
            ),
        });
    }

    return (
        <SectionCard icon={Camera} title="Photos" description={`${photos.length} of ${MAX_DEFECT_PHOTOS}`}>
            {editable && (
                <div className="mb-4 flex justify-end print:hidden">
                    <button
                        type="button"
                        onClick={() => setAdding(true)}
                        disabled={photos.length >= MAX_DEFECT_PHOTOS}
                        title={photos.length >= MAX_DEFECT_PHOTOS ? `At most ${MAX_DEFECT_PHOTOS} photos per defect` : undefined}
                        className="inline-flex h-9 items-center gap-2 rounded-control border border-border bg-surface px-4 font-medium text-ink-2 hover:bg-bg disabled:opacity-60"
                    >
                        <ImagePlus className="size-4" /> Add photos
                    </button>
                </div>
            )}

            <Tabs items={tabs} />

            {adding && <AddPhotosDialog defectId={defectId} already={photos.length} onClose={() => setAdding(false)} />}

            <ConfirmDialog
                open={!!confirm}
                title="Delete photo?"
                message={<>Delete &quot;{confirm?.fileName}&quot; from this defect? The timeline and the audit log keep a note.</>}
                confirmLabel="Delete"
                pending={pending}
                error={error}
                onConfirm={() => confirm && remove(confirm)}
                onClose={() => setConfirm(null)}
            />
        </SectionCard>
    );
}

// ---------- Upload dialog: kind + files ----------

function AddPhotosDialog({ defectId, already, onClose }: { defectId: string; already: number; onClose: () => void }) {
    const [kind, setKind] = useState<DefectPhotoKind>("REPORTED");
    const [files, setFiles] = useState<File[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    // Quick checks (count, size, type) — the API decides by the bytes
    const choose = (next: File[]) => {
        const problem = uploadProblem(next, { kinds: ["image"], maxMb: { image: MAX_DEFECT_PHOTO_MB }, maxCount: MAX_DEFECT_PHOTOS, already, countLabel: "photos per defect" });
        setError(problem);
        if (!problem) setFiles(next);
    };

    const upload = () =>
        startTransition(async () => {
            const form = new FormData();
            files.forEach((f) => form.append("photos", f, f.name));
            const result = await uploadDefectPhotos(defectId, kind, form);
            if (!result.ok) return setError(result.error);
            onClose();
        });

    return (
        <Modal open onClose={onClose} icon={ImagePlus} title="Add photos" description="Photos of the defect, the inspection or the repair" className="max-w-lg">
            <div className="space-y-4 p-6">
                <div role="radiogroup" aria-label="Photo kind" className="grid grid-cols-3 gap-2">
                    {DEFECT_PHOTO_KINDS.map((k) => (
                        <button
                            key={k}
                            type="button"
                            role="radio"
                            aria-checked={kind === k}
                            onClick={() => setKind(k)}
                            className={cn("h-10 rounded-control border font-medium", kind === k ? "border-primary-500 bg-primary-50 text-primary-700" : "border-border bg-surface text-ink-2 hover:bg-bg")}
                        >
                            {PHOTO_KIND_LABEL[k]}
                        </button>
                    ))}
                </div>

                <FileDrop
                    icon={Camera}
                    title="Choose or take photos"
                    hint={`JPG, PNG or WebP · ${MAX_DEFECT_PHOTO_MB} MB each · ${MAX_DEFECT_PHOTOS - already} more allowed`}
                    accept={acceptFor(["image"])}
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
                        Upload {files.length > 0 ? `${files.length} photo(s)` : ""}
                    </button>
                </div>
            </div>
        </Modal>
    );
}
