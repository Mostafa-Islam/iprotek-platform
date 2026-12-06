"use client";
/**
 * File: features/roles/components/role-form.tsx
 * Purpose: Add / Edit Role form in 2 steps (pass "role" to edit an existing one,
 *          "copyFrom" to add a new role prefilled from another — the ⋯ "Duplicate" item):
 *   1) Role Details — name, description, status, data scope
 *   2) Permissions — the permission matrix
 */
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, ChevronLeft, ChevronRight, Loader2, ShieldCheck, UserRound } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import Switch from "@/components/ui/form/switch";
import { ALL_PERMISSIONS, type ModuleKey } from "@/config/modules";
import { cn } from "@/lib/utils";
import { createRole, updateRole } from "../actions";
import { ROLE_STEP1_FIELDS, roleFormSchema, type RoleFormValues } from "../schema";
import { SCOPE_INFO, type DataScope, type Role } from "../types";
import PermissionMatrix from "./permission-matrix";

const STEPS = [
    { label: "Role Details", icon: UserRound },
    { label: "Permissions", icon: ShieldCheck },
];

type RoleFormProps = {
    enabledModules: ModuleKey[];
    role?: Role;            // given → Edit mode (form starts with its values)
    copyFrom?: Role;        // given → Add mode prefilled with "Copy of <name>" (never locked)
    onCancel: () => void;
    onSaved: (values: RoleFormValues) => void;
};

// Start values: the role (Edit), a copy of another role (Duplicate), or empty (Add)
function startValues(role?: Role, copyFrom?: Role): RoleFormValues {
    if (role) return { name: role.name, description: role.description, enabled: role.enabled, scope: role.scope, permissions: role.permissions };
    if (copyFrom) {
        return {
            name: `Copy of ${copyFrom.name}`.slice(0, 100),
            description: copyFrom.description,
            enabled: true,
            scope: copyFrom.scope,
            // "*" (Full Access) becomes the explicit list, so the matrix shows it and it can be trimmed
            permissions: copyFrom.permissions.includes("*") ? [...ALL_PERMISSIONS] : [...copyFrom.permissions],
        };
    }
    return { name: "", description: "", enabled: true, scope: "assigned", permissions: [] };
}

export default function RoleForm({ enabledModules, role, copyFrom, onCancel, onSaved }: RoleFormProps) {
    const [step, setStep] = useState(0);

    const {
        register,
        control,
        handleSubmit,
        trigger,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<RoleFormValues>({
        resolver: zodResolver(roleFormSchema),
        mode: "onChange",
        // Edit → the role's current values; Duplicate → a copy; Add → empty
        defaultValues: startValues(role, copyFrom),
    });

    // Live values for counters and the selected scope card
    const [name, description, scope] = useWatch({ control, name: ["name", "description", "scope"] });

    // Validate step 1 before showing the permissions
    const goNext = async () => {
        if (await trigger(ROLE_STEP1_FIELDS)) setStep(1);
    };

    // Save through the Server Action (update or create); API error → shown in the footer
    const onSubmit = async (values: RoleFormValues) => {
        const result = role ? await updateRole(role.id, values) : await createRole(values);
        if (!result.ok) return setError("root", { message: result.error });
        onSaved(values);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex h-[min(720px,calc(90vh-80px))]">
            {/* ---------- Left: steps menu ---------- */}
            <nav className="hidden w-56 shrink-0 border-e border-border bg-bg/60 p-3 sm:block">
                {STEPS.map((s, i) => (
                    <button
                        key={s.label}
                        type="button"
                        onClick={() => (i > step ? goNext() : setStep(i))}
                        className={cn(
                            "mb-1 flex w-full items-center gap-3 rounded-control px-3 py-2.5 text-start font-medium",
                            step === i ? "bg-primary-100 text-primary-700" : "text-ink-2 hover:bg-primary-50"
                        )}
                    >
                        {i < step ? <Check className="size-4 text-success" /> : <s.icon className="size-4" />}
                        {s.label}
                    </button>
                ))}
            </nav>

            <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex-1 space-y-5 overflow-y-auto p-6">
                    {/* ===== Step 1: Role details ===== */}
                    {step === 0 && (
                        <>
                            <div>
                                <h3 className="text-h3 font-semibold">Role Details</h3>
                                <p className="text-small text-ink-2">Name the role and choose which records it can see</p>
                            </div>

                            <Field label="Role Name" htmlFor="name" required error={errors.name?.message} hint={`${name?.length ?? 0}/100`}>
                                <input id="name" {...register("name")} aria-invalid={!!errors.name} placeholder="e.g. Property Manager" className={cn(inputClass, "h-10")} />
                            </Field>

                            <Field label="Description" htmlFor="description" required error={errors.description?.message} hint={`${description?.length ?? 0}/1000`}>
                                <textarea id="description" rows={3} {...register("description")} aria-invalid={!!errors.description} className={cn(inputClass, "py-2")} />
                            </Field>

                            {/* Data scope — radio cards */}
                            <Field label="Data Scope" required hint="Which records admins with this role can see">
                                <div className="grid gap-3 sm:grid-cols-3">
                                    {(Object.keys(SCOPE_INFO) as DataScope[]).map((s) => (
                                        <label
                                            key={s}
                                            className={cn(
                                                "cursor-pointer rounded-card border p-3",
                                                scope === s ? "border-primary-500 bg-primary-50 ring-3 ring-primary-100" : "border-border hover:border-primary-500"
                                            )}
                                        >
                                            <input type="radio" value={s} {...register("scope")} className="sr-only" />
                                            <p className="font-semibold">{SCOPE_INFO[s].label}</p>
                                            <p className="text-caption text-ink-3">{SCOPE_INFO[s].description}</p>
                                        </label>
                                    ))}
                                </div>
                            </Field>

                            {/* Status */}
                            <div className="rounded-card border border-border bg-bg/50 p-4">
                                <Controller
                                    control={control}
                                    name="enabled"
                                    render={({ field }) => (
                                        <Switch checked={field.value} onChange={field.onChange} label="Role Enabled" description="Disabled roles prevent all admins with this role from logging in" />
                                    )}
                                />
                            </div>
                        </>
                    )}

                    {/* ===== Step 2: Permissions ===== */}
                    {step === 1 && (
                        <>
                            <div>
                                <h3 className="text-h3 font-semibold">Permission Configuration</h3>
                                <p className="text-small text-ink-2">Choose what {name || "this role"} can do in each module. Selecting any action also selects View.</p>
                            </div>

                            <Controller
                                control={control}
                                name="permissions"
                                render={({ field }) => <PermissionMatrix value={field.value} onChange={field.onChange} enabledModules={enabledModules} />}
                            />
                            {errors.permissions && <p className="text-caption text-danger-ink">{errors.permissions.message}</p>}
                        </>
                    )}
                </div>

                {/* ---------- Footer ---------- */}
                <div className="flex items-center justify-between gap-2 border-t border-border bg-bg/60 px-6 py-4">
                    <button type="button" onClick={onCancel} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                        Cancel
                    </button>

                    {/* Save error from the API (e.g. name already used) */}
                    {errors.root && <p role="alert" className="flex-1 text-small font-medium text-danger">{errors.root.message}</p>}

                    <div className="flex gap-2">
                        {step === 1 && (
                            <button key="prev" type="button" onClick={() => setStep(0)} className="inline-flex h-10 items-center gap-1.5 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                                <ChevronLeft className="size-4 rtl:rotate-180" />
                                Previous
                            </button>
                        )}
                        {step === 0 ? (
                            <button key="next" type="button" onClick={goNext} className="inline-flex h-10 items-center gap-1.5 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700">
                                Next
                                <ChevronRight className="size-4 rtl:rotate-180" />
                            </button>
                        ) : (
                            <button
                                key="create"
                                type="submit"
                                disabled={isSubmitting}
                                className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60"
                            >
                                {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                                {role ? "Save Changes" : "Create Role"}
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </form>
    );
}