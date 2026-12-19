"use client";
/**
 * File: components/ui/form/switch.tsx
 * Purpose: On/off toggle with a label and an optional description line.
 *          disabled = read-only look (e.g. settings in view mode).
 */
import { cn } from "@/lib/utils";
import { Tx } from "@/i18n/tx";

type SwitchProps = {
    checked: boolean;
    onChange: (checked: boolean) => void;
    label: string;
    description?: string;
    disabled?: boolean;
};

export default function Switch({ checked, onChange, label, description, disabled = false }: SwitchProps) {
    return (
        <label className={cn("flex items-start gap-3", disabled ? "cursor-default" : "cursor-pointer")}>
            {/* The toggle (a button with role="switch" for accessibility) */}
            <button
                type="button"
                role="switch"
                aria-checked={checked}
                disabled={disabled}
                onClick={() => onChange(!checked)}
                className={cn(
                    "relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition-colors disabled:opacity-60",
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
                <span className="block font-medium text-ink"><Tx>{label}</Tx></span>
                {description && <span className="block text-caption text-ink-3"><Tx>{description}</Tx></span>}
            </span>
        </label>
    );
}