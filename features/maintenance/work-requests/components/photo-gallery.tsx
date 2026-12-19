"use client";
/**
 * File: features/maintenance/work-requests/components/photo-gallery.tsx
 * Purpose: Photos of a work request in the shared PhotoGrid (thumbnails + large view) and, for the
 *          requester while Submitted, "Remove" in each photo's ⋯ menu. Images come through the Next proxy
 *          route (/api/files/work-requests/…) which adds the login token.
 */
import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import PhotoGrid, { type GridPhoto } from "@/components/ui/photo-grid";
import { deleteWorkRequestPhoto } from "../actions";
import { photoUrl } from "../paths";
import type { WorkRequestPhoto } from "../types";
import { Tx } from "@/i18n/tx";

type PhotoGalleryProps = { requestId: string; photos: WorkRequestPhoto[]; canRemove: boolean };

export default function PhotoGallery({ requestId, photos, canRemove }: PhotoGalleryProps) {
    const [confirm, setConfirm] = useState<GridPhoto | null>(null); // photo to remove
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    const remove = (photo: GridPhoto) =>
        startTransition(async () => {
            const result = await deleteWorkRequestPhoto(requestId, photo.id);
            if (!result.ok) return setError(result.error);
            setConfirm(null);
        });

    return (
        <>
            <PhotoGrid
                photos={photos.map((p) => ({ id: p.id, url: photoUrl(requestId, p.id), fileName: p.fileName }))}
                menu={(p) => [{ label: "Remove photo", icon: Trash2, danger: true, hidden: !canRemove, onSelect: () => (setError(null), setConfirm(p)) }]}
            />
            <ConfirmDialog
                open={!!confirm}
                title="Remove photo?"
                message={<><Tx>Remove &quot;{confirm?.fileName}&quot; from this request?</Tx></>}
                confirmLabel="Remove"
                pending={pending}
                error={error}
                onConfirm={() => confirm && remove(confirm)}
                onClose={() => setConfirm(null)}
            />
        </>
    );
}
