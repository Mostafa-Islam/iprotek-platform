"use client";
/**
 * File: features/settings/components/company-logo-card.tsx
 * Purpose: Settings → General, the company logo (Step 41): printed on documents such as the monthly owner report. PNG or JPG, at most
 *          1 MB; upload / replace / remove need "settings.edit". The API checks the bytes and the size again.
 */
import { useRef, useState, useTransition } from "react";
import { ImageIcon, Loader2, Trash2, Upload } from "lucide-react";
import SectionCard from "@/components/ui/section-card";
import { removeLogo, uploadLogo } from "../actions";

const TYPES = ["image/png", "image/jpeg"];
const MAX_MB = 1;

export default function CompanyLogoCard({ canEdit }: { canEdit: boolean }) {
    const input = useRef<HTMLInputElement>(null);
    const [version, setVersion] = useState(0); // a new logo → a new URL, so the browser loads it again
    const [hasLogo, setHasLogo] = useState(true); // false after the image answered 404
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    const upload = (file: File | undefined) => {
        if (!file) return;
        if (!TYPES.includes(file.type)) return setError("Use a PNG or JPG image");
        if (file.size > MAX_MB * 1024 * 1024) return setError(`The logo is larger than ${MAX_MB} MB`);
        startTransition(async () => {
            const form = new FormData();
            form.append("file", file);
            const result = await uploadLogo(form);
            setError(result.ok ? null : result.error);
            if (!result.ok) return;
            setHasLogo(true);
            setVersion((v) => v + 1);
        });
    };

    const remove = () =>
        startTransition(async () => {
            const result = await removeLogo();
            setError(result.ok ? null : result.error);
            if (result.ok) setHasLogo(false);
        });

    return (
        <SectionCard icon={ImageIcon} title="Company logo" description="Printed on documents, e.g. the monthly owner report">
            <div className="flex flex-wrap items-center gap-4">
                <div className="grid h-20 w-44 place-items-center rounded-control border border-border bg-white p-2">
                    {hasLogo ? (
                        // eslint-disable-next-line @next/next/no-img-element -- a private file behind the login, not an asset
                        <img key={version} src={`/api/files/company-logo?v=${version}`} alt="Company logo" onError={() => setHasLogo(false)} className="max-h-full max-w-full object-contain" />
                    ) : (
                        <span className="text-caption text-ink-3">No logo yet</span>
                    )}
                </div>
                {canEdit && (
                    <div className="flex flex-wrap items-center gap-2">
                        <input
                            ref={input}
                            type="file"
                            accept={TYPES.join(",")}
                            aria-label="Logo file"
                            className="hidden"
                            onChange={(e) => {
                                upload(e.target.files?.[0]);
                                e.target.value = ""; // allow choosing the same file again
                            }}
                        />
                        <button type="button" disabled={pending} onClick={() => input.current?.click()} className="inline-flex h-10 items-center gap-2 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg disabled:opacity-60">
                            {pending ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
                            {hasLogo ? "Replace" : "Upload"}
                        </button>
                        {hasLogo && (
                            <button type="button" disabled={pending} onClick={remove} className="inline-flex h-10 items-center gap-2 rounded-control px-3 font-medium text-danger hover:bg-danger-soft disabled:opacity-60">
                                <Trash2 className="size-4" />
                                Remove
                            </button>
                        )}
                    </div>
                )}
                <p className="w-full text-caption text-ink-3">PNG or JPG, at most {MAX_MB} MB</p>
                {error && <p role="alert" className="w-full text-small font-medium text-danger">{error}</p>}
            </div>
        </SectionCard>
    );
}
