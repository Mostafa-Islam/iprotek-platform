/**
 * File: components/ui/form/field.tsx
 * Purpose: Form field wrapper — label (+ red * when required), the input itself,
 * a hint line and the validation error. Also exports shared input styles.
 */
import { cn } from "@/lib/utils";
import { Tx } from "@/i18n/tx";

// Shared style for <input>, <select>, <textarea>; red border when aria-invalid is set
export const inputClass =
    "w-full rounded-control border border-border bg-surface px-3 text-body text-ink outline-none transition placeholder:text-ink-3 focus:border-primary-500 focus:ring-3 focus:ring-primary-100 aria-invalid:border-danger aria-invalid:ring-danger-line disabled:bg-bg disabled:text-ink-3";

type FieldProps = {
    label: string;
    htmlFor?: string;        // id of the input (clicking the label focuses it)
    required?: boolean;
    hint?: React.ReactNode;  // gray help text under the input
    error?: string;          // red validation message (replaces the hint)
    className?: string;
    children: React.ReactNode;
};

export default function Field({ label, htmlFor, required, hint, error, className, children }: FieldProps) {
    return (
        <div className={cn("space-y-1.5", className)}>
            {/* Label */}
            <label htmlFor={htmlFor} className="block text-small font-medium text-ink-2">
                <Tx>{label}</Tx>
                {required && <span className="ms-0.5 text-danger">*</span>}
            </label>

            {/* Input */}
            {children}

            {/* Error first, otherwise the hint */}
            {error ? (
                <p className="text-caption text-danger-ink"><Tx>{error}</Tx></p>
            ) : (
                hint && <p className="text-caption text-ink-3"><Tx>{hint}</Tx></p>
            )}
        </div>
    );
}