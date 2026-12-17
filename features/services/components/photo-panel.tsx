"use client";
/**
 * File: features/services/components/photo-panel.tsx
 * Purpose: Photos with upload and delete (Step 43), used by the finished work of a service request and by the items and meters of a
 *          move-in / move-out form. The caller gives the URLs and the two Server Actions; canEdit false = only looking.
 */
import { useState } from "react";
import { Camera, Loader2, Trash2 } from "lucide-react";
import PhotoGrid from "@/components/ui/photo-grid";
import { acceptFor, uploadProblem } from "@/lib/upload-checks";
import { useAction } from "@/lib/use-action";

type Result = { ok: true; data: unknown } | { ok: false; error: string };

type PhotoPanelProps = {
    photos: { id: string; fileName: string; url: string; caption?: string }[];
    canEdit: boolean;
    maxCount?: number;
    onUpload: (form: FormData) => Promise<Result>;
    onDelete: (photoId: string) => Promise<Result>;
};

export default function PhotoPanel({ photos, canEdit, maxCount = 10, onUpload, onDelete }: PhotoPanelProps) {
    const { pending, error, setError, run } = useAction();
    const [key, setKey] = useState(0); // a new input after each upload, so the same photo can be chosen again

    const choose = (list: FileList | null) => {
        const files = Array.from(list ?? []);
        if (files.length === 0) return;
        const problem = uploadProblem(files, { kinds: ["image"], maxMb: { image: 5 }, maxCount, already: photos.length, countLabel: "photos here" });
        if (problem) return setError(problem);
        const form = new FormData();
        for (const f of files) form.append("photos", f);
        run(() => onUpload(form), () => setKey((k) => k + 1));
    };

    return (
        <div className="space-y-4">
            <PhotoGrid photos={photos} menu={canEdit ? (p) => [{ label: "Delete", icon: Trash2, danger: true, onSelect: () => run(() => onDelete(p.id)) }] : undefined} />
            {canEdit && (
                <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-control border border-border bg-surface px-4 text-small font-medium text-ink-2 hover:bg-bg has-focus-visible:ring-3 has-focus-visible:ring-primary-100">
                    {pending ? <Loader2 className="size-4 animate-spin" /> : <Camera className="size-4" />} Add photos
                    <input key={key} type="file" multiple accept={acceptFor(["image"])} disabled={pending} onChange={(e) => choose(e.target.files)} className="sr-only" />
                </label>
            )}
            {error && (
                <p role="alert" className="text-small font-medium text-danger">
                    {error}
                </p>
            )}
        </div>
    );
}
