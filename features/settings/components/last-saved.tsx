/**
 * File: features/settings/components/last-saved.tsx
 * Purpose: Small line under a settings form: who saved it last and when, or "default values".
 */
import FormattedDate from "@/components/ui/formatted-date";
import { History } from "lucide-react";

type LastSavedProps = { updatedAt: string | null; updatedByName: string | null };

export default function LastSaved({ updatedAt, updatedByName }: LastSavedProps) {
    return (
        <p className="flex items-center gap-1.5 text-caption text-ink-3">
            <History className="size-3.5" />
            {updatedAt ? (
                <>
                    Last saved {updatedByName ? `by ${updatedByName} ` : ""}on <FormattedDate value={updatedAt} time />
                </>
            ) : (
                "Using the default values — not saved yet"
            )}
        </p>
    );
}
