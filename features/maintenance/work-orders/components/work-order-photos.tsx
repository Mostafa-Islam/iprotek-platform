"use client";
/**
 * File: features/maintenance/work-orders/components/work-order-photos.tsx
 * Purpose: "Photos" section of the work-order page: tabs Before / After / Other (+ "From request" = the photos
 *          of the work request it was converted from, read-only), the shared PhotoGrid (large view), "Add photos"
 *          (kind + several files; on a phone the file picker offers the camera) and "Delete photo" in each
 *          photo's ⋯ menu — for the uploader or someone with work-orders.edit, only while the work order is open.
 *          Same rules as the API, which is the real lock (scope, 409 after finishing, magic bytes).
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
import { deleteWorkOrderPhoto, uploadWorkOrderPhotos } from "../actions";
import { workOrderPhotoUrl } from "../paths";
import { MAX_WO_PHOTO_MB, MAX_WO_PHOTOS, WO_PHOTO_KINDS, type WorkOrderPhoto, type WorkOrderPhotoKind } from "../types";

const KIND_LABEL: Record<WorkOrderPhotoKind, string> = { BEFORE: "Before", AFTER: "After", OTHER: "Other" };

type WorkOrderPhotosProps = {
    workOrderId: string;
    photos: WorkOrderPhoto[];
    request?: { requestNumber: string; photos: WorkRequestPhoto[] }; // converted from a request
    open: boolean; // OPEN / IN_PROGRESS / ON_HOLD → photos can change
    canEdit: boolean; // work-orders.edit: upload, delete any photo
    userId: string; // the uploader may delete their own photo
    afterPhotoRequired: boolean; // setting → hint under the After tab
};

export default function WorkOrderPhotos({ workOrderId, photos, request, open, canEdit, userId, afterPhotoRequired }: WorkOrderPhotosProps) {
    const [adding, setAdding] = useState(false);
    const [confirm, setConfirm] = useState<GridPhoto | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    // Who may delete which photo (the API checks it again)
    const byId = new Map(photos.map((p) => [p.id, p]));
    const mayDelete = (id: string) => open && (canEdit || byId.get(id)?.uploadedById === userId);

    const remove = (photo: GridPhoto) =>
        startTransition(async () => {
            const result = await deleteWorkOrderPhoto(workOrderId, photo.id);
            if (!result.ok) return setError(result.error);
            setConfirm(null);
        });

    // One tab per kind; the request's photos as the last tab
    const gridOf = (list: WorkOrderPhoto[]): GridPhoto[] =>
        list.map((p) => ({ id: p.id, url: workOrderPhotoUrl(workOrderId, p.id), fileName: p.fileName, caption: `${KIND_LABEL[p.kind]} · ${p.uploadedByName}` }));
    const tabs: TabItem[] = WO_PHOTO_KINDS.map((kind) => {
        const list = photos.filter((p) => p.kind === kind);
        return {
            id: kind,
            label: KIND_LABEL[kind],
            count: list.length,
            content: (
                <div className="space-y-2">
                    {kind === "AFTER" && afterPhotoRequired && list.length === 0 && open && (
                        <p className="rounded-control border border-warning-line bg-warning-soft px-3 py-2 text-small text-warning-ink">An after photo is required before this work order can be completed.</p>
                    )}
                    <PhotoGrid
                        photos={gridOf(list)}
                        emptyText={`No ${KIND_LABEL[kind].toLowerCase()} photos`}
                        menu={(p) => [{ label: "Delete photo", icon: Trash2, danger: true, hidden: !mayDelete(p.id), onSelect: () => (setError(null), setConfirm(p)) }]}
                    />
                </div>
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
                    <PhotoGrid photos={request.photos.map((p) => ({ id: p.id, url: workOrderPhotoUrl(workOrderId, p.id), fileName: p.fileName, caption: "From request" }))} />
                </div>
            ),
        });
    }

    return (
        <SectionCard icon={Camera} title="Photos" description={`Before / after photos · ${photos.length} of ${MAX_WO_PHOTOS}`}>
            {/* ---------- Add photos (work-orders.edit, while open) ---------- */}
            {canEdit && open && (
                <div className="mb-4 flex justify-end">
                    <button
                        type="button"
                        onClick={() => setAdding(true)}
                        disabled={photos.length >= MAX_WO_PHOTOS}
                        title={photos.length >= MAX_WO_PHOTOS ? `At most ${MAX_WO_PHOTOS} photos per work order` : undefined}
                        className="inline-flex h-9 items-center gap-2 rounded-control border border-border bg-surface px-4 font-medium text-ink-2 hover:bg-bg disabled:opacity-60"
                    >
                        <ImagePlus className="size-4" /> Add photos
                    </button>
                </div>
            )}

            <Tabs items={tabs} />

            {adding && <AddPhotosDialog workOrderId={workOrderId} already={photos.length} onClose={() => setAdding(false)} />}

            <ConfirmDialog
                open={!!confirm}
                title="Delete photo?"
                message={<>Delete &quot;{confirm?.fileName}&quot; from this work order? The timeline and the audit log keep a note.</>}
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

function AddPhotosDialog({ workOrderId, already, onClose }: { workOrderId: string; already: number; onClose: () => void }) {
    const [kind, setKind] = useState<WorkOrderPhotoKind>("BEFORE");
    const [files, setFiles] = useState<File[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    // Quick checks (count, size, type) — the API decides by the bytes
    const choose = (next: File[]) => {
        const problem = uploadProblem(next, { kinds: ["image"], maxMb: { image: MAX_WO_PHOTO_MB }, maxCount: MAX_WO_PHOTOS, already, countLabel: "photos per work order" });
        setError(problem);
        if (!problem) setFiles(next);
    };

    const upload = () =>
        startTransition(async () => {
            const form = new FormData();
            files.forEach((f) => form.append("photos", f, f.name));
            const result = await uploadWorkOrderPhotos(workOrderId, kind, form);
            if (!result.ok) return setError(result.error);
            onClose();
        });

    return (
        <Modal open onClose={onClose} icon={ImagePlus} title="Add photos" description="Before, after or other photos of the work" className="max-w-lg">
            <div className="space-y-4 p-6">
                {/* Kind */}
                <div role="radiogroup" aria-label="Photo kind" className="grid grid-cols-3 gap-2">
                    {WO_PHOTO_KINDS.map((k) => (
                        <button
                            key={k}
                            type="button"
                            role="radio"
                            aria-checked={kind === k}
                            onClick={() => setKind(k)}
                            className={cn(
                                "h-10 rounded-control border font-medium",
                                kind === k ? "border-primary-500 bg-primary-50 text-primary-700" : "border-border bg-surface text-ink-2 hover:bg-bg"
                            )}
                        >
                            {KIND_LABEL[k]}
                        </button>
                    ))}
                </div>

                <FileDrop
                    icon={Camera}
                    title="Choose or take photos"
                    hint={`JPG, PNG or WebP · ${MAX_WO_PHOTO_MB} MB each · ${MAX_WO_PHOTOS - already} more allowed`}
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
