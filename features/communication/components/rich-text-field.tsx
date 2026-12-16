"use client";
/**
 * File: features/communication/components/rich-text-field.tsx
 * Purpose: Text area with a small toolbar (bold, list, link) and a "Preview" switch (Step 42). The buttons write the simple marks of
 *          rich-text.ts around the selected text; the stored text is never HTML.
 */
import { useRef, useState } from "react";
import { Bold, Eye, Link2, List, Pencil } from "lucide-react";
import { inputClass } from "@/components/ui/form/field";
import { cn } from "@/lib/utils";
import { wrapSelection } from "../rich-text";
import RichText from "./rich-text";

type RichTextFieldProps = { id: string; value: string; onChange: (value: string) => void; onBlur?: () => void; invalid?: boolean; rows?: number };

const TOOLS = [
    { mark: "bold", label: "Bold", icon: Bold },
    { mark: "list", label: "List", icon: List },
    { mark: "link", label: "Link (https://…)", icon: Link2 },
] as const;

export default function RichTextField({ id, value, onChange, onBlur, invalid, rows = 8 }: RichTextFieldProps) {
    const area = useRef<HTMLTextAreaElement>(null);
    const [preview, setPreview] = useState(false);

    // Put the mark around the selection, then select the marked text again
    const apply = (mark: (typeof TOOLS)[number]["mark"]) => {
        const el = area.current;
        if (!el) return;
        const next = wrapSelection(value, el.selectionStart, el.selectionEnd, mark);
        onChange(next.text);
        requestAnimationFrame(() => {
            el.focus();
            el.setSelectionRange(next.start, next.end);
        });
    };

    const tool = "grid size-8 place-items-center rounded-control text-ink-2 hover:bg-primary-50 hover:text-primary-600 disabled:opacity-40";
    return (
        <div className="overflow-hidden rounded-control border border-border">
            {/* ---------- Toolbar ---------- */}
            <div className="flex items-center gap-1 border-b border-border bg-bg px-2 py-1">
                {TOOLS.map(({ mark, label, icon: Icon }) => (
                    <button key={mark} type="button" onClick={() => apply(mark)} disabled={preview} title={label} aria-label={label} className={tool}>
                        <Icon className="size-4" />
                    </button>
                ))}
                <button type="button" onClick={() => setPreview(!preview)} aria-pressed={preview} className="ms-auto inline-flex h-8 items-center gap-1.5 rounded-control px-3 text-small font-medium text-primary-600 hover:bg-primary-50">
                    {preview ? <Pencil className="size-4" /> : <Eye className="size-4" />}
                    {preview ? "Write" : "Preview"}
                </button>
            </div>

            {/* ---------- Text or preview ---------- */}
            {preview ? (
                <div className="min-h-40 bg-surface p-4">{value.trim() ? <RichText text={value} /> : <p className="text-ink-3">Nothing written yet.</p>}</div>
            ) : (
                <textarea
                    ref={area}
                    id={id}
                    dir="auto"
                    rows={rows}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    onBlur={onBlur}
                    aria-invalid={invalid}
                    placeholder={"Write your message…\n\n- a line that starts with a dash is a list"}
                    className={cn(inputClass, "rounded-none border-0 py-3 focus:ring-0")}
                />
            )}
        </div>
    );
}
