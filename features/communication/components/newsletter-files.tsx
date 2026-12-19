"use client";
/**
 * File: features/communication/components/newsletter-files.tsx
 * Purpose: "Attachments" card of a newsletter (office, Step 42): list, add and remove while it is a draft — 3 files of 5 MB, 10 MB
 *          together, PDF or image (the API checks the bytes). FileList is also used by the residents' message page.
 */
import { useRef } from "react";
import { FileText, ImageIcon, Loader2, Paperclip, Upload, X } from "lucide-react";
import SectionCard from "@/components/ui/section-card";
import { acceptFor, formatFileSize, uploadProblem } from "@/lib/upload-checks";
import { removeNewsletterFile, uploadNewsletterFiles } from "../actions";
import { myMessageFileUrl, newsletterFileUrl } from "../paths";
import { MAX_NEWSLETTER_FILE_MB, MAX_NEWSLETTER_FILES, MAX_NEWSLETTER_TOTAL_MB, type StoredFile } from "../types";
import { useAction } from "../use-action";
import { SECONDARY_BUTTON } from "./parts";
import { Tx, useTr } from "@/i18n/tx";

export default function NewsletterFiles({ newsletterId, files, canEdit }: { newsletterId: string; files: StoredFile[]; canEdit: boolean }) {
    const input = useRef<HTMLInputElement>(null);
    const { pending, error, setError, run } = useAction();

    const used = files.reduce((sum, f) => sum + f.size, 0);

    const upload = (list: FileList | null) => {
        const chosen = Array.from(list ?? []);
        if (chosen.length === 0) return;
        const problem = uploadProblem(chosen, { kinds: ["pdf", "image"], maxMb: { pdf: MAX_NEWSLETTER_FILE_MB, image: MAX_NEWSLETTER_FILE_MB }, maxCount: MAX_NEWSLETTER_FILES, already: files.length, countLabel: "files per newsletter" });
        if (problem) return setError(problem);
        if (used + chosen.reduce((sum, f) => sum + f.size, 0) > MAX_NEWSLETTER_TOTAL_MB * 1024 * 1024) {
            return setError(`All attachments together can't be larger than ${MAX_NEWSLETTER_TOTAL_MB} MB${used ? ` (it has ${formatFileSize(used)})` : ""}`);
        }
        const form = new FormData();
        chosen.forEach((f) => form.append("files", f, f.name));
        run(() => uploadNewsletterFiles(newsletterId, form));
    };

    return (
        <SectionCard icon={Paperclip} title="Attachments" description={`PDF or image · up to ${MAX_NEWSLETTER_FILES} files of ${MAX_NEWSLETTER_FILE_MB} MB, ${MAX_NEWSLETTER_TOTAL_MB} MB in total${used ? ` · ${formatFileSize(used)} used` : ""}`}>
            {files.length === 0 ? <p className="text-small text-ink-3"><Tx>No files.</Tx></p> : <FileList files={files} urlBase={{ kind: "office", id: newsletterId }} onRemove={canEdit && !pending ? (f) => run(() => removeNewsletterFile(newsletterId, f.id)) : undefined} />}
            {canEdit && files.length < MAX_NEWSLETTER_FILES && (
                <div className="mt-4">
                    <input
                        ref={input}
                        type="file"
                        multiple
                        accept={acceptFor(["pdf", "image"])}
                        className="hidden"
                        onChange={(e) => {
                            upload(e.target.files);
                            e.target.value = ""; // the same file can be chosen again
                        }}
                    />
                    <button type="button" onClick={() => input.current?.click()} disabled={pending} className={SECONDARY_BUTTON}>
                        {pending ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />} <Tx>Add files</Tx>
                    </button>
                </div>
            )}
            {error && (
                <p role="alert" className="mt-3 text-small text-danger">
                    <Tx>{error}</Tx>
                </p>
            )}
        </SectionCard>
    );
}

// Files as links (a new tab; the API checks who opens them)
type FileListProps = { files: StoredFile[]; urlBase: { kind: "office" | "resident"; id: string }; onRemove?: (file: StoredFile) => void };

export function FileList({ files, urlBase, onRemove }: FileListProps) {
    const tr = useTr();
    const urlOf = urlBase.kind === "office" ? newsletterFileUrl : myMessageFileUrl;
    return (
        <ul className="space-y-2">
            {files.map((f) => {
                const Icon = f.mimeType === "application/pdf" ? FileText : ImageIcon;
                return (
                    <li key={f.id} className="flex items-center gap-3 rounded-control border border-border px-3 py-2 text-small">
                        <Icon className="size-4 shrink-0 text-ink-3" />
                        <a href={urlOf(urlBase.id, f.id)} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 truncate font-medium text-primary-600 hover:underline">
                            {f.fileName}
                        </a>
                        <span className="text-caption text-ink-3">{formatFileSize(f.size)}</span>
                        {onRemove && (
                            <button type="button" onClick={() => onRemove(f)} aria-label={tr(`Remove ${f.fileName}`)} className="rounded p-1 text-ink-3 hover:bg-danger-soft hover:text-danger">
                                <X className="size-4" />
                            </button>
                        )}
                    </li>
                );
            })}
        </ul>
    );
}
