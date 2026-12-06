"use client";
/**
 * File: features/settings/components/field-requirement-control.tsx
 * Purpose: 3-state segmented control for one work-order field:
 *          ✓ Required / ○ Optional / ✕ Disabled. "allowDisabled = false" hides Disabled (description).
 *          disabled = read-only view (settings not in Edit mode).
 */
import { Check, Circle, X, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { FieldRequirement } from "../types";

// Look of each state when selected
const OPTIONS: { value: FieldRequirement; label: string; icon: LucideIcon; on: string }[] = [
    { value: "required", label: "Required", icon: Check, on: "bg-primary-600 text-white" },
    { value: "optional", label: "Optional", icon: Circle, on: "bg-surface text-ink shadow-card" },
    { value: "disabled", label: "Disabled", icon: X, on: "bg-danger-soft text-danger-ink" },
];

type FieldRequirementControlProps = {
    label: string;                 // field name, for screen readers
    value: FieldRequirement;
    onChange: (value: FieldRequirement) => void;
    disabled?: boolean;
    allowDisabled?: boolean;
};

export default function FieldRequirementControl({ label, value, onChange, disabled = false, allowDisabled = true }: FieldRequirementControlProps) {
    return (
        <div role="radiogroup" aria-label={label} className="inline-flex rounded-control border border-border bg-bg p-0.5">
            {OPTIONS.filter((o) => allowDisabled || o.value !== "disabled").map((o) => {
                const selected = value === o.value;
                return (
                    <button
                        key={o.value}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        disabled={disabled}
                        onClick={() => onChange(o.value)}
                        className={cn(
                            "inline-flex h-8 items-center gap-1.5 rounded-[8px] px-3 text-small font-medium transition-colors",
                            selected ? o.on : "text-ink-3 enabled:hover:text-ink",
                            disabled && !selected && "opacity-50"
                        )}
                    >
                        <o.icon className="size-3.5" />
                        {o.label}
                    </button>
                );
            })}
        </div>
    );
}
