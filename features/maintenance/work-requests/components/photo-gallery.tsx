"use client";
/**
 * File: features/maintenance/work-requests/components/photo-gallery.tsx
 * Purpose: Photos of a work request — thumbnails (click = open full size in a new tab) and, for the
 *          requester while Submitted, a remove button. Images come through the Next proxy route
 *          (/api/files/work-requests/…) which adds the login token.
 */
import { useState, useTransition } from "react";
import { Camera, Loader2, X } from "lucide-react";
import { deleteWorkRequestPhoto } from "../actions";
import { photoUrl } from "../paths";
import type { WorkRequestPhoto } from "../types";

type PhotoGalleryProps = { requestId: string; photos: WorkRequestPhoto[]; canRemove: boolean };

export default function PhotoGallery({ requestId, photos, canRemove }: PhotoGalleryProps) {
    const [error, setError] = useState<string | null>(null);
    const [removing, setRemoving] = useState<string | null>(null);
    const [, startTransition] = useTransition();

    const remove = (photoId: string) =>
        startTransition(async () => {
            setError(null);
            setRemoving(photoId);
            const result = await deleteWorkRequestPhoto(requestId, photoId);
            setRemoving(null);
            if (!result.ok) setError(result.error);
        });

    if (!photos.length) {
        return (
            <p className="flex items-center gap-2 text-small text-ink-3">
                <Camera className="size-4" /> No photos
            </p>
        );
    }

    return (
        <div>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {photos.map((p) => (
                    <li key={p.id} className="group relative overflow-hidden rounded-control border border-border bg-bg">
                        <a href={photoUrl(requestId, p.id)} target="_blank" rel="noreferrer" title={p.fileName}>
                            {/* eslint-disable-next-line @next/next/no-img-element -- private, proxied image (next/image would cache it publicly) */}
                            <img src={photoUrl(requestId, p.id)} alt={p.fileName} className="aspect-4/3 w-full object-cover" loading="lazy" />
                        </a>
                        {canRemove && (
                            <button
                                type="button"
                                aria-label={`Remove ${p.fileName}`}
                                onClick={() => remove(p.id)}
                                disabled={removing === p.id}
                                className="absolute end-2 top-2 grid size-7 place-items-center rounded-full bg-surface/90 text-danger-ink shadow-card hover:bg-surface"
                            >
                                {removing === p.id ? <Loader2 className="size-4 animate-spin" /> : <X className="size-4" />}
                            </button>
                        )}
                    </li>
                ))}
            </ul>
            {error && <p role="alert" className="mt-2 text-small text-danger">{error}</p>}
        </div>
    );
}
