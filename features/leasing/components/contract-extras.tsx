"use client";
/**
 * File: features/leasing/components/contract-extras.tsx
 * Purpose: The fields both contract forms share (lease + management agreement): notice months, the Ministry of
 *          Municipality registration number / date (can be added later), renewal terms, special terms, office notes.
 */
import type { FieldErrors, UseFormRegister } from "react-hook-form";
import { FileText } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import FormSection from "@/components/ui/form/form-section";
import { cn } from "@/lib/utils";


type ExtrasValues = { noticeMonths: number; renewalTerms: string; terms: string; notes: string; registrationNumber: string; registrationDate: string };

export default function ContractExtras<T extends ExtrasValues>({ register, errors }: { register: UseFormRegister<T>; errors: FieldErrors<T> }) {
    // The extras share their field names in both forms
    const reg = register as unknown as UseFormRegister<ExtrasValues>;
    const err = errors as FieldErrors<ExtrasValues>;
    return (
        <FormSection icon={FileText} title="Notice, renewal and registration">
            <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Notice (months)" htmlFor="noticeMonths" error={err.noticeMonths?.message}>
                    <input id="noticeMonths" type="number" min={0} max={12} {...reg("noticeMonths", { valueAsNumber: true })} className={cn(inputClass, "h-10")} />
                </Field>
                <Field label="Registration no." htmlFor="registrationNumber" error={err.registrationNumber?.message} hint="Ministry of Municipality — can be added later">
                    <input id="registrationNumber" {...reg("registrationNumber")} className={cn(inputClass, "h-10")} />
                </Field>
                <Field label="Registered on" htmlFor="registrationDate" error={err.registrationDate?.message}>
                    <input id="registrationDate" type="date" {...reg("registrationDate")} className={cn(inputClass, "h-10")} />
                </Field>
            </div>
            <Field label="Renewal terms" htmlFor="renewalTerms" error={err.renewalTerms?.message}>
                <textarea id="renewalTerms" rows={2} {...reg("renewalTerms")} placeholder="e.g. renews for 12 months unless notice is given 2 months before the end" className={cn(inputClass, "py-2")} />
            </Field>
            <Field label="Special terms" htmlFor="terms" error={err.terms?.message}>
                <textarea id="terms" rows={2} {...reg("terms")} className={cn(inputClass, "py-2")} />
            </Field>
            <Field label="Office notes" htmlFor="notes" error={err.notes?.message}>
                <textarea id="notes" rows={2} {...reg("notes")} className={cn(inputClass, "py-2")} />
            </Field>
        </FormSection>
    );
}
