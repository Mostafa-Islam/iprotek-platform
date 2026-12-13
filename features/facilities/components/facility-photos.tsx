"use client";
/**
 * File: features/facilities/components/facility-photos.tsx
 * Purpose: "Photos" tab of the facility page: the shared PhotoGrid (large view; ⋯ = Set as main photo / Delete) and
 *          "Upload photos" (JPG / PNG / WebP, 5 MB each, 10 per facility — the API checks the bytes). The main photo shows
 *          in the list, the page header and the residents' "Book a facility" cards. Changes need facilities.edit.
 */
import { useState, useTransition } from "react";
import { Loader2, Star, Trash2, Upload } from "lucide-react";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import FileDrop from "@/components/ui/form/file-drop";
import Modal from "@/components/ui/modal";
import PhotoGrid from "@/components/ui/photo-grid";
import { acceptFor, uploadProblem } from "@/lib/upload-checks";
import { deleteFacilityPhoto, setFacilityMainPhoto, uploadFacilityPhotos } from "../actions";
import { facilityPhotoUrl } from "../paths";
import { MAX_FACILITY_PHOTO_MB, MAX_FACILITY_PHOTOS, type FacilityPhoto } from "../types";

type FacilityPhotosProps = { facilityId: string; photos: FacilityPhoto[]; canEdit: boolean };

export default function FacilityPhotos({ facilityId, photos, canEdit }: FacilityPhotosProps) {
    const [uploading, setUploading] = useState(false);
    const [confirm, setConfirm] = useState<FacilityPhoto | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();
    const byId = new Map(photos.map((p) => [p.id, p]));

    const setMain = (photoId: string) =>
        startTransition(async () => {
            setError(null);
            const result = await setFacilityMainPhoto(facilityId, photoId);
            if (!result.ok) setError(result.error);
        });
    const remove = (photo: FacilityPhoto) =>
        startTransition(async () => {
            const result = await deleteFacilityPhoto(facilityId, photo.id);
            if (!result.ok) return setError(result.error);
            setConfirm(null);
        });

    return (
        <div className="space-y-4">
            {/* ---------- Header: count + upload ---------- */}
            <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-2 text-small text-ink-3">
                    {photos.length} of {MAX_FACILITY_PHOTOS} photos · JPG, PNG, WebP up to {MAX_FACILITY_PHOTO_MB} MB — residents see them when they book
                    {pending && <Loader2 className="size-4 animate-spin" />}
                </p>
                {canEdit && (
                    <button
                        type="button"
                        onClick={() => setUploading(true)}
                        disabled={photos.length >= MAX_FACILITY_PHOTOS}
                        className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60"
                    >
                        <Upload className="size-4" /> Upload photos
                    </button>
                )}
            </div>
            {error && !confirm && (
                <p role="alert" className="text-small text-danger">
                    {error}
                </p>
            )}

            <PhotoGrid
                photos={photos.map((p) => ({ id: p.id, url: facilityPhotoUrl(facilityId, p.id), fileName: p.fileName, caption: p.uploadedByName, main: p.isMain }))}
                emptyText="No photos yet"
                menu={(p) =>
                    canEdit
                        ? [
                              { label: "Set as main photo", icon: Star, hidden: !!p.main, onSelect: () => setMain(p.id) },
                              { label: "Delete", icon: Trash2, danger: true, onSelect: () => (setError(null), setConfirm(byId.get(p.id)!)) },
                          ]
                        : []
                }
            />

            {uploading && <UploadDialog facilityId={facilityId} already={photos.length} onClose={() => setUploading(false)} />}

            <ConfirmDialog
                open={!!confirm}
                title="Delete photo?"
                message={
                    <>
                        Delete &quot;{confirm?.fileName}&quot;?{confirm?.isMain ? " It is the main photo — the oldest photo left becomes the main one." : ""}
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

// ---------- Upload dialog ----------

function UploadDialog({ facilityId, already, onClose }: { facilityId: string; already: number; onClose: () => void }) {
    const [files, setFiles] = useState<File[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    // Quick checks (count, size, type) — the API decides by the bytes
    const choose = (next: File[]) => {
        const problem = uploadProblem(next, { kinds: ["image"], maxMb: { image: MAX_FACILITY_PHOTO_MB }, maxCount: MAX_FACILITY_PHOTOS, already, countLabel: "photos per facility" });
        setError(problem);
        if (!problem) setFiles(next);
    };

    const upload = () =>
        startTransition(async () => {
            const form = new FormData();
            files.forEach((f) => form.append("photos", f, f.name));
            const result = await uploadFacilityPhotos(facilityId, form);
            if (!result.ok) return setError(result.error);
            onClose();
        });

    return (
        <Modal open onClose={onClose} icon={Upload} title="Upload photos" description="What residents see when they choose a facility" className="max-w-lg">
            <div className="space-y-4 p-6">
                <FileDrop icon={Upload} title="Choose photos" hint={`JPG, PNG, WebP up to ${MAX_FACILITY_PHOTO_MB} MB · ${MAX_FACILITY_PHOTOS - already} more allowed`} accept={acceptFor(["image"])} value={files} onChange={choose} />
                {error && (
                    <p role="alert" className="text-small text-danger">
                        {error}
                    </p>
                )}
                <div className="flex justify-end gap-2">
                    <button type="button" onClick={onClose} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                        Cancel
                    </button>
                    <button type="button" onClick={upload} disabled={pending || files.length === 0} className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60">
                        {pending && <Loader2 className="size-4 animate-spin" />}
                        Upload {files.length || ""}
                    </button>
                </div>
            </div>
        </Modal>
    );
}
