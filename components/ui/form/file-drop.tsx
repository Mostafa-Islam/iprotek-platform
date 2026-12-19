"use client";
/**
 * File: components/ui/form/file-drop.tsx
 * Purpose: Drag & drop (or click) upload area. Keeps the chosen files in a list
 * with their size and a remove button. Files are uploaded when the back end exists.
 * multiple = false → one file only (a new one replaces it), e.g. the bulk-import .xlsx.
 */
import { useRef, useState } from "react";
import type { LucideIcon } from "lucide-react";
import { FileIcon, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Tx, useTr } from "@/i18n/tx";

type FileDropProps = {
    icon: LucideIcon;
    title: string;           // e.g. "Upload unit photos"
    hint: string;            // e.g. "Supported: JPG, PNG, WebP (Max 10MB each)"
    accept: string;          // e.g. "image/*" or ".pdf,.jpg,.png"
    value: File[];
    onChange: (files: File[]) => void;
    multiple?: boolean;      // default true
};

// 1536000 → "1.5 MB"
const formatSize = (bytes: number) =>
    bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`;

export default function FileDrop({ icon: Icon, title, hint, accept, value, onChange, multiple = true }: FileDropProps) {
    const tr = useTr();
    const inputRef = useRef<HTMLInputElement>(null);
    const [dragging, setDragging] = useState(false); // highlight while a file is dragged over

    // Add new files to the existing list (one file only: the new one replaces it)
    const addFiles = (list: FileList | null) => {
        if (!list?.length) return;
        onChange(multiple ? [...value, ...Array.from(list)] : [list[list.length - 1]]);
    };

    return (
        <div>
            {/* Drop area (also clickable) */}
            <div
                role="button"
                tabIndex={0}
                onClick={() => inputRef.current?.click()}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && inputRef.current?.click()}
                onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                    e.preventDefault();
                    setDragging(false);
                    addFiles(e.dataTransfer.files);
                }}
                className={cn(
                    "flex cursor-pointer flex-col items-center rounded-card border-2 border-dashed px-6 py-8 text-center transition-colors",
                    dragging ? "border-primary-500 bg-primary-50" : "border-border-strong bg-bg/50 hover:border-primary-500"
                )}
            >
                <span className="mb-3 grid size-12 place-items-center rounded-full bg-primary-100 text-primary-600">
                    <Icon className="size-5" />
                </span>
                <p className="font-medium text-ink"><Tx>{title}</Tx></p>
                <p className="mt-1 text-small text-ink-2"><Tx>{multiple ? "Click or drag & drop multiple files" : "Click or drag & drop a file"}</Tx></p>
                <p className="mt-0.5 text-caption text-ink-3"><Tx>{hint}</Tx></p>

                {/* Hidden real file input */}
                <input
                    ref={inputRef}
                    type="file"
                    multiple={multiple}
                    accept={accept}
                    className="hidden"
                    onChange={(e) => {
                        addFiles(e.target.files);
                        e.target.value = ""; // allow choosing the same file again
                    }}
                />
            </div>

            {/* Chosen files */}
            {value.length > 0 && (
                <ul className="mt-2 space-y-1.5">
                    {value.map((file, i) => (
                        <li key={`${file.name}-${i}`} className="flex items-center gap-2 rounded-control border border-border px-3 py-2 text-small">
                            <FileIcon className="size-4 text-ink-3" />
                            <span className="flex-1 truncate">{file.name}</span>
                            <span className="text-caption text-ink-3">{formatSize(file.size)}</span>
                            <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label={tr("Remove file")} className="rounded p-1 text-ink-3 hover:bg-danger-soft hover:text-danger">
                                <X className="size-3.5" />
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}