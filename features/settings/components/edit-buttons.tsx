"use client";
/**
 * File: features/settings/components/edit-buttons.tsx
 * Purpose: The footer of a settings card that is read-only until "Edit": Edit → Cancel / Save Changes, the API error and
 *          "Settings saved" (Step 41: email cards).
 */
import { CheckCircle2, Loader2, Pencil } from "lucide-react";

type EditButtonsProps = { canEdit: boolean; editing: boolean; saving: boolean; saved: boolean; error?: string; onEdit: () => void; onCancel: () => void };

export default function EditButtons({ canEdit, editing, saving, saved, error, onEdit, onCancel }: EditButtonsProps) {
    return (
        <div className="flex items-center justify-end gap-2">
            {error && <p role="alert" className="me-auto text-small font-medium text-danger">{error}</p>}
            {saved && !editing && (
                <p role="status" className="flex items-center gap-1.5 text-small font-medium text-success-ink">
                    <CheckCircle2 className="size-4" />
                    Settings saved
                </p>
            )}
            {canEdit &&
                (editing ? (
                    <>
                        <button key="cancel" type="button" onClick={onCancel} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                            Cancel
                        </button>
                        <button key="save" type="submit" disabled={saving} className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60">
                            {saving && <Loader2 className="size-4 animate-spin" />}
                            Save Changes
                        </button>
                    </>
                ) : (
                    <button key="edit" type="button" onClick={onEdit} className="inline-flex h-10 items-center gap-2 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                        <Pencil className="size-4" />
                        Edit
                    </button>
                ))}
        </div>
    );
}
