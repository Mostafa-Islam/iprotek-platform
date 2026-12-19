/**
 * File: components/ui/dialog-footer.tsx
 * Purpose: Footer of a form inside a Modal: the API error, "Back" and the submit button with its spinner (Step 43).
 */
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Tx } from "@/i18n/tx";

type DialogFooterProps = { label: string; pending: boolean; error?: string | null; danger?: boolean; disabled?: boolean; onClose: () => void };

export default function DialogFooter({ label, pending, error, danger, disabled, onClose }: DialogFooterProps) {
    return (
        <div className="flex items-center justify-end gap-2 border-t border-border bg-bg/60 px-6 py-4">
            {error && (
                <p role="alert" className="me-auto text-small font-medium text-danger">
                    <Tx>{error}</Tx>
                </p>
            )}
            <button type="button" onClick={onClose} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                <Tx>Back</Tx>
            </button>
            <button
                type="submit"
                disabled={pending || disabled}
                className={cn("inline-flex h-10 items-center gap-2 rounded-control px-5 font-medium text-white disabled:opacity-60", danger ? "bg-danger hover:opacity-90" : "bg-primary-600 hover:bg-primary-700")}
            >
                {pending && <Loader2 className="size-4 animate-spin" />}
                <Tx>{label}</Tx>
            </button>
        </div>
    );
}
