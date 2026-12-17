"use client";
/**
 * File: features/services/components/request-side.tsx
 * Purpose: Two small client parts of the service request page (Step 43): the photos of the finished work (from "In progress" on) and the
 *          office notes (never shown to residents).
 */
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { inputClass } from "@/components/ui/form/field";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import { deleteRequestPhoto, saveOfficeNotes, uploadRequestPhotos } from "../actions";
import { requestPhotoUrl } from "../paths";
import type { ServiceRequestDetail } from "../types";
import PhotoPanel from "./photo-panel";

export function RequestPhotos({ request, canEdit }: { request: ServiceRequestDetail; canEdit: boolean }) {
    const started = request.status === "IN_PROGRESS" || request.status === "DONE";
    return (
        <PhotoPanel
            photos={request.photos.map((p) => ({ id: p.id, fileName: p.fileName, url: requestPhotoUrl(request.id, p.id), caption: p.uploadedByName }))}
            canEdit={canEdit && started}
            onUpload={(form) => uploadRequestPhotos(request.id, form)}
            onDelete={(photoId) => deleteRequestPhoto(request.id, photoId)}
        />
    );
}

export function OfficeNotes({ id, notes, canEdit }: { id: string; notes: string; canEdit: boolean }) {
    const [text, setText] = useState(notes);
    const { pending, error, run } = useAction();
    if (!canEdit) return <p className="text-small text-ink-2">{notes || "No notes"}</p>;
    return (
        <form
            onSubmit={(e) => {
                e.preventDefault();
                run(() => saveOfficeNotes(id, text.trim()));
            }}
            className="space-y-3"
        >
            <textarea aria-label="Office notes" rows={3} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} className={cn(inputClass, "py-2")} />
            <div className="flex items-center gap-3">
                <button type="submit" disabled={pending || text.trim() === notes} className="inline-flex h-9 items-center gap-2 rounded-control bg-primary-600 px-4 text-small font-medium text-white hover:bg-primary-700 disabled:opacity-60">
                    {pending && <Loader2 className="size-4 animate-spin" />} Save notes
                </button>
                {error && <p role="alert" className="text-small font-medium text-danger">{error}</p>}
            </div>
        </form>
    );
}
