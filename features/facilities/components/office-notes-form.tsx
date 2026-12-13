"use client";
/**
 * File: features/facilities/components/office-notes-form.tsx
 * Purpose: Office notes of a booking (facilities.edit) — never shown to residents. Saved with "Save notes"; the change is
 *          audited. Without the permission the notes are shown read-only.
 */
import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { inputClass } from "@/components/ui/form/field";
import { cn } from "@/lib/utils";
import { updateBookingNotes } from "../actions";

export default function OfficeNotesForm({ bookingId, notes, canEdit }: { bookingId: string; notes?: string; canEdit: boolean }) {
    const [text, setText] = useState(notes ?? "");
    const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
    const [pending, startTransition] = useTransition();

    if (!canEdit) return <p className="whitespace-pre-line text-small text-ink-2">{notes || "No office notes."}</p>;

    const save = () =>
        startTransition(async () => {
            const result = await updateBookingNotes(bookingId, text.trim());
            setMessage(result.ok ? { ok: true, text: "Saved" } : { ok: false, text: result.error });
        });

    return (
        <div className="space-y-2">
            <textarea aria-label="Office notes" rows={3} value={text} onChange={(e) => (setText(e.target.value), setMessage(null))} maxLength={1000} className={cn(inputClass, "py-2")} />
            <div className="flex items-center gap-3">
                <button type="button" onClick={save} disabled={pending || text.trim() === (notes ?? "")} className="inline-flex h-9 items-center gap-2 rounded-control border border-border bg-surface px-4 text-small font-medium text-ink-2 hover:bg-bg disabled:opacity-60">
                    {pending && <Loader2 className="size-4 animate-spin" />}
                    Save notes
                </button>
                {message && <p className={cn("text-small", message.ok ? "text-success-ink" : "text-danger")}>{message.text}</p>}
            </div>
        </div>
    );
}
