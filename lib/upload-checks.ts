/**
 * File: lib/upload-checks.ts
 * Purpose: Quick checks of chosen files in the browser (count, size, type) so the user gets a message before
 *          uploading. Only a convenience: the browser's file type can lie — the API decides by the file's bytes
 *          (src/common/storage/uploads.ts), with the same limits and messages.
 *          Also the Server Action body limit (25 MB in next.config) → one upload stays under UPLOAD_BATCH_MB.
 */

export type UploadKind = "image" | "pdf";

// Types the browser reports for each kind
const BROWSER_TYPES: Record<UploadKind, string[]> = {
    image: ["image/jpeg", "image/png", "image/webp"],
    pdf: ["application/pdf"],
};
const KIND_TEXT: Record<UploadKind, string> = { image: "a JPG, PNG or WebP image", pdf: "a PDF" };

// The input's "accept" for these kinds (phones offer the camera for images)
export const acceptFor = (kinds: UploadKind[]) => kinds.flatMap((k) => BROWSER_TYPES[k]).join(",");

// Server Actions accept 25 MB bodies; keep a margin for the form fields
export const UPLOAD_BATCH_MB = 24;

type UploadLimits = {
    kinds: UploadKind[];
    maxMb: Partial<Record<UploadKind, number>>;
    maxCount: number;
    already: number; // files the record already has
    countLabel: string; // "photos per work order"
};

// First problem with the chosen files, or null
export function uploadProblem(files: File[], limits: UploadLimits): string | null {
    if (limits.already + files.length > limits.maxCount) {
        return `At most ${limits.maxCount} ${limits.countLabel}${limits.already ? ` (${limits.already} already added)` : ""}`;
    }
    for (const f of files) {
        const kind = limits.kinds.find((k) => BROWSER_TYPES[k].includes(f.type));
        if (!kind) return `"${f.name}" is not ${limits.kinds.map((k) => KIND_TEXT[k]).join(" or ")}`;
        const max = limits.maxMb[kind];
        if (max !== undefined && f.size > max * 1024 * 1024) return `"${f.name}" is larger than ${max} MB`;
    }
    const total = files.reduce((sum, f) => sum + f.size, 0);
    if (total > UPLOAD_BATCH_MB * 1024 * 1024) return `Upload at most ${UPLOAD_BATCH_MB} MB at a time — split the files into smaller groups`;
    return null;
}

// 1536000 → "1.5 MB", 20480 → "20 KB"
export const formatFileSize = (bytes: number) => (bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);
