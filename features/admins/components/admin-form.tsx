"use client";
/**
 * File: features/admins/components/admin-form.tsx
 * Purpose: Add / Edit Admin form — personal info (Qatar ID types, +974 phone), one role,
 * location access (buildings, only needed when the role's scope is "Assigned"),
 * tags and "send activation now" (add only). Pass "admin" to edit an existing one.
 */
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Building2, Info, Loader2, Mail, ShieldCheck, UserRound } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import Switch from "@/components/ui/form/switch";
import TagInput from "@/components/ui/form/tag-input";
import { cn } from "@/lib/utils";
import type { Building } from "@/features/locations/types";
import { SCOPE_INFO, type Role } from "@/features/roles/types";
import { createAdmin, updateAdmin } from "../actions";
import { PHONE_CODES, adminFormSchema, type AdminFormValues } from "../schema";
import { ID_TYPES, type Admin } from "../types";

type AdminFormProps = {
    roles: Role[];
    buildings: Building[];
    admin?: Admin;          // given → Edit mode (form starts with its values)
    onCancel: () => void;
    // activationUrl only after creating (edit doesn't make a new link)
    onSaved: (values: AdminFormValues, activationUrl?: string) => void;
};

// Empty form for "Add Admin"
const EMPTY_VALUES: AdminFormValues = {
    name: "",
    jobTitle: "",
    idType: "",
    idNumber: "",
    email: "",
    phoneCode: "+974",
    phone: "",
    roleId: "",
    buildingIds: [],
    tags: [],
    sendActivation: true,
};

// Existing admin → form values ("+974 55123456" is split back into code + digits)
function toFormValues(admin: Admin): AdminFormValues {
    const [code, ...rest] = admin.phone.split(" ");
    const knownCode = (PHONE_CODES as readonly string[]).includes(code);
    return {
        name: admin.name,
        jobTitle: admin.jobTitle,
        idType: admin.idType ?? "",
        idNumber: admin.idNumber ?? "",
        email: admin.email,
        phoneCode: knownCode ? (code as AdminFormValues["phoneCode"]) : "+974",
        phone: (knownCode ? rest.join("") : admin.phone).replace(/\D/g, ""), // digits only
        roleId: admin.roleId,
        buildingIds: admin.buildingIds,
        tags: admin.tags,
        sendActivation: false,
    };
}

// Small section title used inside the form
function Section({ icon: Icon, title, children }: { icon: typeof UserRound; title: string; children: React.ReactNode }) {
    return (
        <section className="space-y-4">
            <h3 className="flex items-center gap-2 font-semibold text-primary-700">
                <Icon className="size-4" />
                {title}
            </h3>
            {children}
        </section>
    );
}

export default function AdminForm({ roles, buildings, admin, onCancel, onSaved }: AdminFormProps) {
    const {
        register,
        control,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<AdminFormValues>({
        resolver: zodResolver(adminFormSchema),
        mode: "onTouched",
        // Edit → the admin's current values; Add → empty
        defaultValues: admin ? toFormValues(admin) : EMPTY_VALUES,
    });

    // The chosen role decides whether building access is needed
    const roleId = useWatch({ control, name: "roleId" });
    const role = roles.find((r) => r.id === roleId);
    const needsBuildings = role?.scope === "assigned";

    // Save through the Server Action (update or create); API error → shown in the footer
    const onSubmit = async (values: AdminFormValues) => {
        if (admin) {
            const result = await updateAdmin(admin.id, values);
            if (!result.ok) return setError("root", { message: result.error });
            return onSaved(values);
        }

        const result = await createAdmin(values);
        if (!result.ok) return setError("root", { message: result.error });
        onSaved(values, result.data.activationUrl);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex max-h-[calc(90vh-80px)] flex-col">
            <div className="flex-1 space-y-8 overflow-y-auto p-6">
                {/* ---------- Admin information ---------- */}
                <Section icon={UserRound} title="Admin Information">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Name" htmlFor="name" required error={errors.name?.message}>
                            <input id="name" {...register("name")} aria-invalid={!!errors.name} placeholder="Enter name" className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="Job Title" htmlFor="jobTitle" error={errors.jobTitle?.message}>
                            <input id="jobTitle" {...register("jobTitle")} placeholder="e.g. Property Manager" className={cn(inputClass, "h-10")} />
                        </Field>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="ID Type" htmlFor="idType" error={errors.idType?.message}>
                            <select id="idType" {...register("idType")} aria-invalid={!!errors.idType} className={cn(inputClass, "h-10")}>
                                <option value="">Select ID type</option>
                                {ID_TYPES.map((t) => (
                                    <option key={t} value={t}>
                                        {t}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field label="ID Number" htmlFor="idNumber" error={errors.idNumber?.message}>
                            <input id="idNumber" {...register("idNumber")} aria-invalid={!!errors.idNumber} placeholder="e.g. 28463400123" className={cn(inputClass, "h-10")} />
                        </Field>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Email" htmlFor="email" required error={errors.email?.message}>
                            <input id="email" type="email" {...register("email")} aria-invalid={!!errors.email} placeholder="name@company.qa" className={cn(inputClass, "h-10")} />
                        </Field>

                        {/* Phone = country code + number */}
                        <Field label="Phone No." htmlFor="phone" required error={errors.phone?.message}>
                            <div className="flex">
                                <select {...register("phoneCode")} aria-label="Country code" className={cn(inputClass, "h-10 w-24 rounded-e-none border-e-0")}>
                                    {PHONE_CODES.map((c) => (
                                        <option key={c} value={c}>
                                            {c}
                                        </option>
                                    ))}
                                </select>
                                <input
                                    id="phone"
                                    inputMode="numeric"
                                    {...register("phone")}
                                    aria-invalid={!!errors.phone}
                                    placeholder="5512 3456"
                                    className={cn(inputClass, "h-10 rounded-s-none")}
                                />
                            </div>
                        </Field>
                    </div>
                </Section>

                {/* ---------- Access ---------- */}
                <Section icon={ShieldCheck} title="Access">
                    <Field label="Role" htmlFor="roleId" required error={errors.roleId?.message}>
                        <select id="roleId" {...register("roleId")} aria-invalid={!!errors.roleId} className={cn(inputClass, "h-10")}>
                            <option value="">Select role</option>
                            {roles.map((r) => (
                                <option key={r.id} value={r.id} disabled={!r.enabled}>
                                    {r.name}
                                    {!r.enabled ? " (disabled)" : ""}
                                </option>
                            ))}
                        </select>
                    </Field>

                    {/* What the role's scope means for this admin */}
                    {role && (
                        <div className="flex gap-2 rounded-control border border-primary-100 bg-primary-50 px-4 py-3 text-small text-primary-700">
                            <Info className="mt-0.5 size-4 shrink-0" />
                            <p>
                                <b>{SCOPE_INFO[role.scope].label}</b> — {SCOPE_INFO[role.scope].description}.
                                {role.scope === "all" && " No building selection needed."}
                            </p>
                        </div>
                    )}

                    {/* Building access (only for "assigned" scope) */}
                    {needsBuildings && (
                        <Field label="Building Access" hint="The admin only sees data from these buildings">
                            <Controller
                                control={control}
                                name="buildingIds"
                                render={({ field }) => (
                                    <div className="grid max-h-48 gap-1 overflow-y-auto rounded-control border border-border p-2 sm:grid-cols-2">
                                        {buildings.map((b) => (
                                            <label key={b.id} className="flex items-center gap-2 rounded px-2 py-1.5 text-small hover:bg-primary-50">
                                                <input
                                                    type="checkbox"
                                                    className="size-4 accent-primary-600"
                                                    checked={field.value.includes(b.id)}
                                                    onChange={(e) => field.onChange(e.target.checked ? [...field.value, b.id] : field.value.filter((id) => id !== b.id))}
                                                />
                                                <Building2 className="size-3.5 text-ink-3" />
                                                {b.name}
                                            </label>
                                        ))}
                                    </div>
                                )}
                            />
                        </Field>
                    )}

                    <Field label="Tags" htmlFor="tags" hint="Optional — maximum 10 tags" error={errors.tags?.message}>
                        <Controller control={control} name="tags" render={({ field }) => <TagInput id="tags" value={field.value} onChange={field.onChange} />} />
                    </Field>
                </Section>

                {/* ---------- Activation (only when adding) ---------- */}
                {!admin && (
                    <div className="flex items-center gap-3 rounded-card border border-primary-100 bg-primary-50/60 p-4">
                        <span className="grid size-9 shrink-0 place-items-center rounded-control bg-primary-600 text-white">
                            <Mail className="size-4" />
                        </span>
                        <div className="flex-1">
                            <p className="font-semibold">Send Activation Now?</p>
                            <p className="text-caption text-ink-2">The admin gets an email to set a password and activate the account</p>
                        </div>
                        <Controller control={control} name="sendActivation" render={({ field }) => <Switch checked={field.value} onChange={field.onChange} label="" />} />
                    </div>
                )}
            </div>

            {/* ---------- Footer ---------- */}
            <div className="flex items-center justify-end gap-2 border-t border-border bg-bg/60 px-6 py-4">
                {/* Save error from the API (e.g. email already used) */}
                {errors.root && <p role="alert" className="me-auto text-small font-medium text-danger">{errors.root.message}</p>}

                <button type="button" onClick={onCancel} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                    Cancel
                </button>
                <button type="submit" disabled={isSubmitting} className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60">
                    {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                    {admin ? "Save Changes" : "Create Admin"}
                </button>
            </div>
        </form>
    );
}