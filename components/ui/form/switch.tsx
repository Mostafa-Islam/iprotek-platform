"use client";
/**
 * File: components/ui/form/switch.tsx
 * Purpose: On/off toggle with a label and an optional description line.
 */
import { cn } from "@/lib/utils";

type SwitchProps = {
    checked: boolean;
    onChange: (checked: boolean) => void;
    label: string;
    description?: string;
};

export default function Switch({ checked, onChange, label, description }: SwitchProps) {
    return (
        <label className="flex cursor-pointer items-start gap-3">
            {/* The toggle (a button with role="switch" for accessibility) */}
            <button
                type="button"
                role="switch"
                aria-checked={checked}
                onClick={() => onChange(!checked)}
                className={cn(
                    "relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition-colors",
                    checked ? "bg-primary-600" : "bg-border-strong"
                )}
            >
                {/* The moving knob */}
                <span
                    className={cn(
                        "absolute top-0.5 size-4 rounded-full bg-white shadow transition-[inset-inline-start]",
                        checked ? "start-[18px]" : "start-0.5"
                    )}
                />
            </button>

            {/* Text */}
            <span>
                <span className="block font-medium text-ink">{label}</span>
                {description && <span className="block text-caption text-ink-3">{description}</span>}
            </span>
        </label>
    );
}