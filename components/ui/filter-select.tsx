"use client";
/**
 * File: components/ui/filter-select.tsx
 * Purpose: Small "All …" dropdown used in the filter bars above tables
 *          (users, staff, assets). "" = no filter.
 */
import { inputClass } from "@/components/ui/form/field";
import { cn } from "@/lib/utils";
import { Tx } from "@/i18n/tx";

type FilterSelectProps = {
    label: string; // plural, e.g. "Buildings" → first option "All buildings"
    value: string;
    options: { label: string; value: string }[];
    onChange: (value: string) => void;
};

export default function FilterSelect({ label, value, options, onChange }: FilterSelectProps) {
    return (
        <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className={cn(inputClass, "h-9 w-auto min-w-36")}>
            <option value=""><Tx>All {label.toLowerCase()}</Tx></option>
            {options.map((o) => (
                <option key={o.value} value={o.value}>
                    <Tx>{o.label}</Tx>
                </option>
            ))}
        </select>
    );
}
