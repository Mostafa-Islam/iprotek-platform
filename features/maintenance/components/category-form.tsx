"use client";
/**
 * File: features/maintenance/components/category-form.tsx
 * Purpose: Add / Edit Category form for any type (asset, part, work order, PM) —
 *          name, code (read-only on edit), description, badge color.
 *          Add: pass "type". Edit: pass "category" (its type and code can't change).
 */
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Loader2 } from "lucide-react";
import Badge from "@/components/ui/badge";
import Field, { inputClass } from "@/components/ui/form/field";
import { cn } from "@/lib/utils";
import { createCategory, updateCategory } from "../actions";
import { EMPTY_CATEGORY_VALUES, toCategoryFormValues, toCategoryPayload } from "../payload";
import { categoryFormSchema, type CategoryFormValues } from "../schema";
import { CATEGORY_COLOR_OPTIONS } from "../tones";
import type { Category, CategoryType } from "../types";

type CategoryFormProps = {
    type: CategoryType;       // list the new category goes into (ignored when editing)
    category?: Category;      // given → Edit mode
    onCancel: () => void;
    onSaved: (values: CategoryFormValues) => void;
};

export default function CategoryForm({ type, category, onCancel, onSaved }: CategoryFormProps) {
    const {
        register,
        control,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<CategoryFormValues>({
        resolver: zodResolver(categoryFormSchema),
        mode: "onTouched",
        defaultValues: category ? toCategoryFormValues(category) : EMPTY_CATEGORY_VALUES,
    });

    // Live preview of the badge
    const [name, color] = useWatch({ control, name: ["name", "color"] });

    // Save (create or update); API errors (duplicate name / code) go to the footer
    const onSubmit = async (values: CategoryFormValues) => {
        const result = category ? await updateCategory(category.id, toCategoryPayload(values)) : await createCategory(toCategoryPayload(values, type));
        if (!result.ok) return setError("root", { message: result.error });
        onSaved(values);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col">
            <div className="space-y-5 p-6">
                <div className="grid gap-4 sm:grid-cols-3">
                    <Field label="Name" htmlFor="name" required error={errors.name?.message} className="sm:col-span-2">
                        <input id="name" {...register("name")} aria-invalid={!!errors.name} placeholder="e.g. Fire Safety" className={cn(inputClass, "h-10")} />
                    </Field>
                    {/* Code: set once (lists and reports use it) */}
                    <Field label="Code" htmlFor="code" required error={errors.code?.message} hint={category ? "Can't be changed" : "e.g. FIRE"}>
                        <input
                            id="code"
                            {...register("code")}
                            readOnly={!!category}
                            aria-invalid={!!errors.code}
                            placeholder="FIRE"
                            className={cn(inputClass, "h-10 font-mono uppercase", category && "cursor-not-allowed bg-bg text-ink-3")}
                        />
                    </Field>
                </div>

                <Field label="Description" htmlFor="description" error={errors.description?.message}>
                    <textarea id="description" rows={2} {...register("description")} placeholder="What goes in this category" className={cn(inputClass, "py-2")} />
                </Field>

                {/* Color chips + live badge preview */}
                <Field label="Badge Color" hint={<>Preview: <Badge tone={color}>{name || "Category"}</Badge></>}>
                    <Controller
                        control={control}
                        name="color"
                        render={({ field }) => (
                            <div className="flex flex-wrap gap-2">
                                {CATEGORY_COLOR_OPTIONS.map((o) => (
                                    <button
                                        key={o.value}
                                        type="button"
                                        aria-pressed={field.value === o.value}
                                        onClick={() => field.onChange(o.value)}
                                        className={cn("rounded-full", field.value === o.value && "ring-3 ring-primary-100")}
                                    >
                                        <Badge tone={o.value}>
                                            {field.value === o.value && <Check className="size-3" />}
                                            {o.label}
                                        </Badge>
                                    </button>
                                ))}
                            </div>
                        )}
                    />
                </Field>
            </div>

            {/* ---------- Footer ---------- */}
            <div className="flex items-center justify-end gap-2 border-t border-border bg-bg/60 px-6 py-4">
                {errors.root && <p role="alert" className="me-auto text-small font-medium text-danger">{errors.root.message}</p>}

                <button type="button" onClick={onCancel} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                    Cancel
                </button>
                <button type="submit" disabled={isSubmitting} className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60">
                    {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                    {category ? "Save Changes" : "Create Category"}
                </button>
            </div>
        </form>
    );
}
