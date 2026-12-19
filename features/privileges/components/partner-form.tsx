"use client";
/**
 * File: features/privileges/components/partner-form.tsx
 * Purpose: Add / Edit partner (Step 44; pass "partner" to edit): name, category, contact, address, active dates. The logo and the offers
 *          are on the partner's page.
 */
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import DialogFooter from "@/components/ui/dialog-footer";
import Field, { inputClass } from "@/components/ui/form/field";
import { cn } from "@/lib/utils";
import { savePartner } from "../actions";
import { partnerFormSchema, toPartnerPayload, toPartnerValues, type PartnerFormValues } from "../schema";
import { CATEGORY_OPTIONS } from "../tones";
import type { Partner } from "../types";

export default function PartnerForm({ partner, today, onClose }: { partner?: Partner; today: string; onClose: () => void }) {
    const router = useRouter();
    const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<PartnerFormValues>({ resolver: zodResolver(partnerFormSchema), mode: "onTouched", defaultValues: toPartnerValues(partner, today) });

    const onSubmit = async (v: PartnerFormValues) => {
        const result = await savePartner(partner?.id, toPartnerPayload(v));
        if (!result.ok) return setError("root", { message: result.error });
        onClose();
        if (!partner && result.data.id) router.push(`/privileges/partners/${result.data.id}`); // add the offers there
    };

    // One text field
    const input = (name: keyof PartnerFormValues, label: string, more: { required?: boolean; hint?: string; type?: string; dir?: "rtl"; placeholder?: string } = {}) => (
        <Field label={label} htmlFor={name} required={more.required} hint={more.hint} error={errors[name]?.message}>
            <input id={name} type={more.type ?? "text"} dir={more.dir} placeholder={more.placeholder} {...register(name)} aria-invalid={!!errors[name]} className={cn(inputClass, "h-10")} />
        </Field>
    );

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex max-h-[calc(90vh-80px)] flex-col">
            <div className="grid flex-1 content-start gap-4 overflow-y-auto p-6 sm:grid-cols-2">
                {input("name", "Name", { required: true, placeholder: "e.g. Corniche Café" })}
                {input("nameAr", "Arabic name", { dir: "rtl" })}
                <Field label="Category" htmlFor="category">
                    <select id="category" {...register("category")} className={cn(inputClass, "h-10")}>
                        {CATEGORY_OPTIONS.map((c) => (
                            <option key={c.value} value={c.value}>
                                {c.label}
                            </option>
                        ))}
                    </select>
                </Field>
                <Field label="Status" htmlFor="status" hint="Inactive = its offers are hidden">
                    <select id="status" {...register("status")} className={cn(inputClass, "h-10")}>
                        <option value="ACTIVE">Active</option>
                        <option value="INACTIVE">Inactive</option>
                    </select>
                </Field>
                {input("contactName", "Contact person")}
                {input("contactPhone", "Phone", { hint: "Shown to residents", placeholder: "+974 44123456" })}
                {input("contactEmail", "Email", { type: "email" })}
                {input("address", "Address", { hint: "Shown to residents" })}
                {input("startsOn", "First day", { type: "date", required: true })}
                {input("endsOn", "Last day", { type: "date", hint: "Empty = no end" })}
            </div>
            <DialogFooter label={partner ? "Save Changes" : "Add Partner"} pending={isSubmitting} error={errors.root?.message} onClose={onClose} />
        </form>
    );
}
