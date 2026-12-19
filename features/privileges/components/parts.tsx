"use client";
/**
 * File: features/privileges/components/parts.tsx
 * Purpose: Small parts shared by the module's office pages (Step 44): button styles, Chips (several choices), TierChip (the tier's own
 *          colour), PictureButton (one picture upload), ReasonDialog (an action that needs a reason).
 */
import { useRef, useState } from "react";
import { Check, Loader2, Upload, type LucideIcon } from "lucide-react";
import DialogFooter from "@/components/ui/dialog-footer";
import Field, { inputClass } from "@/components/ui/form/field";
import Modal from "@/components/ui/modal";
import { acceptFor, uploadProblem } from "@/lib/upload-checks";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import { textOn } from "../tones";

export const PRIMARY_BUTTON = "inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60";
export const SECONDARY_BUTTON = "inline-flex h-10 items-center gap-2 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg disabled:opacity-60";

export function TierChip({ name, color }: { name: string; color: string }) {
    return (
        <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-caption font-semibold whitespace-nowrap" style={{ backgroundColor: color, color: textOn(color) }}>
            {name}
        </span>
    );
}

export function Chips<T extends string | number>({ value, options, onChange }: { value: T[]; options: { value: T; label: string }[]; onChange: (value: T[]) => void }) {
    return (
        <div className="flex flex-wrap gap-2">
            {options.map((o) => {
                const on = value.includes(o.value);
                return (
                    <button
                        key={o.value}
                        type="button"
                        aria-pressed={on}
                        onClick={() => onChange(on ? value.filter((x) => x !== o.value) : [...value, o.value])}
                        className={cn("inline-flex h-8 items-center gap-1 rounded-full border px-3 text-small font-medium", on ? "border-primary-500 bg-primary-50 text-primary-700" : "border-border bg-surface text-ink-2 hover:border-primary-500")}
                    >
                        {on && <Check className="size-3.5" />}
                        {o.label}
                    </button>
                );
            })}
        </div>
    );
}

type Result = { ok: true; data: unknown } | { ok: false; error: string };

export function PictureButton({ label, upload }: { label: string; upload: (form: FormData) => Promise<Result> }) {
    const input = useRef<HTMLInputElement>(null);
    const { pending, error, setError, run } = useAction();
    const choose = (file: File | undefined) => {
        if (!file) return;
        const problem = uploadProblem([file], { kinds: ["image"], maxMb: { image: 3 }, maxCount: 1, already: 0, countLabel: "image" });
        if (problem) return setError(problem);
        const form = new FormData();
        form.append("file", file, file.name);
        run(() => upload(form));
    };
    return (
        <span className="inline-flex flex-wrap items-center gap-2">
            <input
                ref={input}
                type="file"
                accept={acceptFor(["image"])}
                className="hidden"
                onChange={(e) => {
                    choose(e.target.files?.[0]);
                    e.target.value = ""; // the same file can be chosen again
                }}
            />
            <button type="button" onClick={() => input.current?.click()} disabled={pending} className={cn(SECONDARY_BUTTON, "h-8 px-3 text-small")}>
                {pending ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
                {label}
            </button>
            {error && (
                <span role="alert" className="text-small text-danger">
                    {error}
                </span>
            )}
        </span>
    );
}

export function ReasonDialog({ icon, title, text, label, minLength = 3, onSubmit, onClose }: { icon: LucideIcon; title: string; text: string; label: string; minLength?: number; onSubmit: (reason: string) => Promise<Result>; onClose: () => void }) {
    const [reason, setReason] = useState("");
    const { pending, error, run } = useAction();
    return (
        <Modal open onClose={onClose} icon={icon} title={title} className="max-w-lg">
            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    run(() => onSubmit(reason.trim()), onClose);
                }}
            >
                <div className="space-y-4 p-6">
                    <p className="text-small text-ink-2">{text}</p>
                    <Field label="Reason" htmlFor="reason" required>
                        <input id="reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} className={cn(inputClass, "h-10")} />
                    </Field>
                </div>
                <DialogFooter label={label} danger pending={pending} error={error} disabled={reason.trim().length < minLength} onClose={onClose} />
            </form>
        </Modal>
    );
}
