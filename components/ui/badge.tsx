/**
 * File: components/ui/badge.tsx
 * Purpose: Small colored pill for statuses and types (Active, Inactive, Highrise, Overdue…).
 * Pick a color with the "tone" prop.
 */
import { cn } from "@/lib/utils";
import { Tx } from "@/i18n/tx";

// Colors available — each uses the soft background, soft border and dark text from our tokens
const TONES = {
    primary: "bg-primary-50 text-primary-700 border-primary-100",
    success: "bg-success-soft text-success-ink border-success-line",
    warning: "bg-warning-soft text-warning-ink border-warning-line",
    danger: "bg-danger-soft text-danger-ink border-danger-line",
    purple: "bg-purple-soft text-purple border-purple-soft",
    indigo: "bg-indigo-soft text-indigo border-indigo-soft",
    teal: "bg-teal-soft text-teal border-teal-soft",
    neutral: "bg-bg text-ink-2 border-border",
} as const;

export type BadgeTone = keyof typeof TONES;

type BadgeProps = {
    tone?: BadgeTone;
    dot?: boolean;       // small colored dot before the text (used for statuses)
    className?: string;
    children: React.ReactNode;
};

export default function Badge({ tone = "neutral", dot, className, children }: BadgeProps) {
    return (
        <span
            className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-caption font-medium whitespace-nowrap",
                TONES[tone],
                className
            )}
        >
            {/* Dot uses the current text color */}
            {dot && <span className="size-1.5 rounded-full bg-current" />}
            <Tx>{children}</Tx>
        </span>
    );
}