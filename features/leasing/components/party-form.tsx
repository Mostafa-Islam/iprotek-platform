"use client";
/**
 * File: features/leasing/components/party-form.tsx
 * Purpose: Add / Edit Party form (one form for both) — a person (name, QID / passport, phone, email) or a company (name,
 *          CR number, phone, email + its CONTACT PERSON: name, phone, ID — on a lease that person becomes the Master
 *          Tenant, so it is required), the Qatar National Address and notes. The same Qatar rules as the API.
 *          Edit is opened from the party page only (users with leasing.edit get the full ID numbers there).
 */
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Building, Contact, Loader2, MapPin, UserRound } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import FormSection from "@/components/ui/form/form-section";
import { ID_TYPES } from "@/config/qatar";
import { cn } from "@/lib/utils";
import { createParty, updateParty } from "../actions";
import { EMPTY_PARTY, toPartyPayload, toPartyValues } from "../payload";
import { partyFormSchema, type PartyFormValues } from "../schema";
import type { Party } from "../types";
import PhoneInput from "./phone-input";

type PartyFormProps = { party?: Party; onCancel: () => void; onSaved: (message: string) => void };

export default function PartyForm({ party, onCancel, onSaved }: PartyFormProps) {
    const {
        register,
        control,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<PartyFormValues>({ resolver: zodResolver(partyFormSchema), mode: "onTouched", defaultValues: party ? toPartyValues(party) : EMPTY_PARTY });
    const company = useWatch({ control, name: "type" }) === "COMPANY";

    const onSubmit = async (values: PartyFormValues) => {
        const payload = toPartyPayload(values);
        if (party) {
            const result = await updateParty(party.id, payload);
            if (!result.ok) return setError("root", { message: result.error });
            return onSaved(`${party.code} saved`);
        }
        const result = await createParty(payload);
        if (!result.ok) return setError("root", { message: result.error });
        onSaved(`${result.data.code} added`);
    };

    // ID type select (shared by the person and the contact person)
    const idTypeSelect = (name: "idType" | "contactIdType") => (
        <select id={name} {...register(name)} className={cn(inputClass, "h-10")}>
            <option value="">—</option>
            {ID_TYPES.map((t) => (
                <option key={t} value={t}>
                    {t}
                </option>
            ))}
        </select>
    );

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex max-h-[calc(90vh-80px)] flex-col">
            <div className="flex-1 space-y-8 overflow-y-auto p-6">
                {/* ---------- Who ---------- */}
                <FormSection icon={company ? Building : UserRound} title={company ? "Company" : "Person"}>
                    <div className="grid gap-4 sm:grid-cols-3">
                        <Field label="Type" htmlFor="type" required>
                            <select id="type" {...register("type")} className={cn(inputClass, "h-10")}>
                                <option value="INDIVIDUAL">Person</option>
                                <option value="COMPANY">Company</option>
                            </select>
                        </Field>
                        <Field label={company ? "Company name" : "Full name"} htmlFor="name" required error={errors.name?.message}>
                            <input id="name" {...register("name")} aria-invalid={!!errors.name} className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="Name (Arabic)" htmlFor="nameAr" error={errors.nameAr?.message}>
                            <input id="nameAr" dir="rtl" {...register("nameAr")} className={cn(inputClass, "h-10")} />
                        </Field>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-3">
                        {company ? (
                            <Field label="CR number" htmlFor="crNumber" error={errors.crNumber?.message}>
                                <input id="crNumber" {...register("crNumber")} placeholder="e.g. 123456/1" className={cn(inputClass, "h-10")} />
                            </Field>
                        ) : (
                            <>
                                <Field label="ID type" htmlFor="idType" error={errors.idType?.message}>
                                    {idTypeSelect("idType")}
                                </Field>
                                <Field label="ID number" htmlFor="idNumber" error={errors.idNumber?.message}>
                                    <input id="idNumber" {...register("idNumber")} aria-invalid={!!errors.idNumber} className={cn(inputClass, "h-10")} />
                                </Field>
                            </>
                        )}
                        <Field label="Status" htmlFor="status">
                            <select id="status" {...register("status")} className={cn(inputClass, "h-10")}>
                                <option value="ACTIVE">Active</option>
                                <option value="INACTIVE">Inactive</option>
                            </select>
                        </Field>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Phone" htmlFor="phone" required error={errors.phone?.message}>
                            <PhoneInput id="phone" code={register("phoneCode")} number={register("phone")} invalid={!!errors.phone} />
                        </Field>
                        <Field label="Email" htmlFor="email" error={errors.email?.message}>
                            <input id="email" type="email" {...register("email")} className={cn(inputClass, "h-10")} />
                        </Field>
                    </div>
                </FormSection>

                {/* ---------- Contact person (companies) ---------- */}
                {company && (
                    <FormSection icon={Contact} title="Contact person">
                        <p className="text-small text-ink-3">On a lease, this person becomes the unit&apos;s Master Tenant.</p>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field label="Name" htmlFor="contactName" required error={errors.contactName?.message}>
                                <input id="contactName" {...register("contactName")} aria-invalid={!!errors.contactName} className={cn(inputClass, "h-10")} />
                            </Field>
                            <Field label="Phone" htmlFor="contactPhone" required error={errors.contactPhone?.message}>
                                <PhoneInput id="contactPhone" code={register("contactPhoneCode")} number={register("contactPhone")} invalid={!!errors.contactPhone} />
                            </Field>
                        </div>
                        <div className="grid gap-4 sm:grid-cols-3">
                            <Field label="ID type" htmlFor="contactIdType" required>
                                {idTypeSelect("contactIdType")}
                            </Field>
                            <Field label="ID number" htmlFor="contactIdNumber" required error={errors.contactIdNumber?.message}>
                                <input id="contactIdNumber" {...register("contactIdNumber")} aria-invalid={!!errors.contactIdNumber} className={cn(inputClass, "h-10")} />
                            </Field>
                            <Field label="Email" htmlFor="contactEmail" error={errors.contactEmail?.message}>
                                <input id="contactEmail" type="email" {...register("contactEmail")} className={cn(inputClass, "h-10")} />
                            </Field>
                        </div>
                    </FormSection>
                )}

                {/* ---------- Address ---------- */}
                <FormSection icon={MapPin} title="Qatar National Address">
                    <div className="grid gap-4 sm:grid-cols-4">
                        <Field label="City" htmlFor="city">
                            <input id="city" {...register("city")} className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="Zone" htmlFor="zone">
                            <input id="zone" inputMode="numeric" {...register("zone")} className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="Street" htmlFor="street">
                            <input id="street" inputMode="numeric" {...register("street")} className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="Building no." htmlFor="buildingNo">
                            <input id="buildingNo" inputMode="numeric" {...register("buildingNo")} className={cn(inputClass, "h-10")} />
                        </Field>
                    </div>
                    {/* Can be named as the agent on enquiries, offers and leases (Step 40) */}
                    <label className="flex cursor-pointer items-start gap-3 rounded-control border border-border p-3">
                        <input type="checkbox" {...register("isAgent")} className="mt-1" />
                        <span>
                            <span className="block text-small font-medium text-ink">Agent / broker</span>
                            <span className="block text-caption text-ink-3">Can be named on enquiries, offers and leases, and gets a commission</span>
                        </span>
                    </label>
                    <Field label="Notes" htmlFor="notes" error={errors.notes?.message}>
                        <textarea id="notes" rows={2} {...register("notes")} className={cn(inputClass, "py-2")} />
                    </Field>
                </FormSection>
            </div>

            {/* ---------- Footer ---------- */}
            <div className="flex items-center justify-end gap-2 border-t border-border bg-bg/60 px-6 py-4">
                {errors.root && <p role="alert" className="me-auto text-small font-medium text-danger">{errors.root.message}</p>}
                <button type="button" onClick={onCancel} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                    Cancel
                </button>
                <button type="submit" disabled={isSubmitting} className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60">
                    {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                    {party ? "Save Changes" : "Add Party"}
                </button>
            </div>
        </form>
    );
}
