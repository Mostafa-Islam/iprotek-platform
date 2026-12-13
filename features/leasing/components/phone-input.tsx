"use client";
/**
 * File: features/leasing/components/phone-input.tsx
 * Purpose: Country code + number side by side (the leasing forms: prospect, party, contact person) — the same look as
 *          the vendor / resident forms. The form registers both fields and passes them in.
 */
import type { UseFormRegisterReturn } from "react-hook-form";
import { inputClass } from "@/components/ui/form/field";
import { PHONE_CODES } from "@/config/qatar";
import { cn } from "@/lib/utils";

type PhoneInputProps = { id: string; code: UseFormRegisterReturn; number: UseFormRegisterReturn; invalid?: boolean };

export default function PhoneInput({ id, code, number, invalid }: PhoneInputProps) {
    return (
        <div className="flex">
            <select {...code} aria-label="Country code" className={cn(inputClass, "h-10 w-24 rounded-e-none border-e-0")}>
                {PHONE_CODES.map((c) => (
                    <option key={c} value={c}>
                        {c}
                    </option>
                ))}
            </select>
            <input id={id} inputMode="numeric" {...number} aria-invalid={invalid} placeholder="5512 3456" className={cn(inputClass, "h-10 rounded-s-none")} />
        </div>
    );
}
