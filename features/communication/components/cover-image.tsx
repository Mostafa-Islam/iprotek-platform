"use client";
/**
 * File: features/communication/components/cover-image.tsx
 * Purpose: "Cover image" card of an announcement or event (office, Step 42): one image, add / replace / remove. JPG, PNG or WebP up to
 *          5 MB — the API checks the bytes.
 */
import { useRef } from "react";
import { ImageIcon, Loader2, Trash2, Upload } from "lucide-react";
import SectionCard from "@/components/ui/section-card";
import { acceptFor, uploadProblem } from "@/lib/upload-checks";
import { removeCover, uploadCover } from "../actions";
import { announcementImageUrl, eventImageUrl } from "../paths";
import { MAX_IMAGE_MB } from "../types";
import { useAction } from "../use-action";
import { SECONDARY_BUTTON } from "./parts";

// version = updatedAt: a replaced image has the same address, so the browser needs another one
type CoverImageProps = { kind: "announcements" | "events"; id: string; hasImage: boolean; version: string; canEdit: boolean };

export default function CoverImage({ kind, id, hasImage, version, canEdit }: CoverImageProps) {
    const input = useRef<HTMLInputElement>(null);
    const { pending, error, setError, run } = useAction();
    const url = kind === "announcements" ? announcementImageUrl(id) : eventImageUrl(id);

    const upload = (file: File | undefined) => {
        if (!file) return;
        const problem = uploadProblem([file], { kinds: ["image"], maxMb: { image: MAX_IMAGE_MB }, maxCount: 1, already: 0, countLabel: "image" });
        if (problem) return setError(problem);
        const form = new FormData();
        form.append("file", file, file.name);
        run(() => uploadCover(kind, id, form));
    };

    return (
        <SectionCard icon={ImageIcon} title="Cover image" description={`Optional · JPG, PNG or WebP up to ${MAX_IMAGE_MB} MB`}>
            {hasImage ? (
                // eslint-disable-next-line @next/next/no-img-element -- private, proxied image (next/image would cache it publicly)
                <img src={`${url}?v=${encodeURIComponent(version)}`} alt="" className="max-h-64 w-full rounded-control border border-border object-cover" />
            ) : (
                <p className="text-small text-ink-3">No image.</p>
            )}
            {canEdit && (
                <div className="mt-4 flex flex-wrap items-center gap-2">
                    <input
                        ref={input}
                        type="file"
                        accept={acceptFor(["image"])}
                        className="hidden"
                        onChange={(e) => {
                            upload(e.target.files?.[0]);
                            e.target.value = ""; // the same file can be chosen again
                        }}
                    />
                    <button type="button" onClick={() => input.current?.click()} disabled={pending} className={SECONDARY_BUTTON}>
                        {pending ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
                        {hasImage ? "Replace" : "Add image"}
                    </button>
                    {hasImage && (
                        <button type="button" onClick={() => run(() => removeCover(kind, id))} disabled={pending} className={SECONDARY_BUTTON}>
                            <Trash2 className="size-4" /> Remove
                        </button>
                    )}
                </div>
            )}
            {error && (
                <p role="alert" className="mt-3 text-small text-danger">
                    {error}
                </p>
            )}
        </SectionCard>
    );
}
