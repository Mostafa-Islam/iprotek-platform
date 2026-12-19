/**
 * File: components/ui/star-rating.tsx
 * Purpose: Stars (Step 43): Stars = a given rating (read-only, "4 of 5 stars" for screen readers) · StarInput = choosing 1 to 5 (a radio
 *          group, so the arrow keys work) · StarAverage = "★ 4.3 (12)" for lists.
 */
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { Tx } from "@/i18n/tx";

const ALL = [1, 2, 3, 4, 5];

export function Stars({ value, className }: { value: number; className?: string }) {
    return (
        <span role="img" aria-label={`${value} of 5 stars`} className={cn("inline-flex gap-0.5 whitespace-nowrap", className)}>
            {ALL.map((n) => (
                <Star key={n} aria-hidden className={cn("size-4", n <= value ? "fill-warning text-warning" : "text-border-strong")} />
            ))}
        </span>
    );
}

export function StarAverage({ average, count }: { average: number; count: number }) {
    return (
        <span className="inline-flex items-center gap-1 whitespace-nowrap">
            <Star aria-hidden className="size-4 fill-warning text-warning" />
            <span className="font-semibold text-ink">{average.toFixed(1)}</span>
            <span className="text-caption text-ink-3">({count})</span>
        </span>
    );
}

const WORDS = ["", "Very bad", "Bad", "OK", "Good", "Very good"];

export function StarInput({ value, onChange }: { value: number; onChange: (stars: number) => void }) {
    return (
        <fieldset className="flex flex-wrap items-center gap-1">
            <legend className="sr-only"><Tx>Your rating</Tx></legend>
            {ALL.map((n) => (
                <label key={n} className="cursor-pointer rounded-control p-1 has-focus-visible:ring-3 has-focus-visible:ring-primary-100">
                    <input type="radio" name="stars" value={n} checked={value === n} onChange={() => onChange(n)} className="sr-only" />
                    <span className="sr-only">{`${n} — ${WORDS[n]}`}</span>
                    <Star aria-hidden className={cn("size-9 transition-colors", n <= value ? "fill-warning text-warning" : "text-border-strong hover:text-warning")} />
                </label>
            ))}
            <span className="ms-2 text-small font-medium text-ink-2"><Tx>{WORDS[value] || "Choose 1 to 5 stars"}</Tx></span>
        </fieldset>
    );
}
