"use client";
/**
 * File: components/ui/form/tag-input.tsx
 * Purpose: Tags field — type a tag and press Enter (or +) to add it; click × to remove.
 * Controlled: receives the tags array and returns the new array through onChange.
 */
import { useState } from "react";
import { Plus, X } from "lucide-react";
import { inputClass } from "./field";
import { cn } from "@/lib/utils";

type TagInputProps = {
    id?: string;
    value: string[];
    onChange: (tags: string[]) => void;
    placeholder?: string;
};

export default function TagInput({ id, value, onChange, placeholder = "Type a tag and press Enter" }: TagInputProps) {
    const [text, setText] = useState("");

    // Add the typed tag (trimmed, no duplicates)
    const add = () => {
        const tag = text.trim();
        if (tag && !value.includes(tag)) onChange([...value, tag]);
        setText("");
    };

    return (
        <div>
            {/* Input + add button */}
            <div className="flex gap-2">
                <input
                    id={id}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    onKeyDown={(e) => {
                        // Enter adds the tag instead of submitting the form
                        if (e.key === "Enter") {
                            e.preventDefault();
                            add();
                        }
                    }}
                    placeholder={placeholder}
                    className={cn(inputClass, "h-10")}
                />
                <button type="button" onClick={add} aria-label="Add tag" className="grid size-10 shrink-0 place-items-center rounded-control border border-border text-ink-2 hover:bg-primary-50">
                    <Plus className="size-4" />
                </button>
            </div>

            {/* Current tags */}
            {value.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                    {value.map((tag) => (
                        <span key={tag} className="inline-flex items-center gap-1 rounded-full border border-primary-100 bg-primary-50 py-0.5 ps-2.5 pe-1 text-caption font-medium text-primary-700">
                            {tag}
                            <button type="button" onClick={() => onChange(value.filter((t) => t !== tag))} aria-label={`Remove ${tag}`} className="rounded-full p-0.5 hover:bg-primary-100">
                                <X className="size-3" />
                            </button>
                        </span>
                    ))}
                </div>
            )}
        </div>
    );
}