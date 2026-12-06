"use client";
/**
 * File: features/locations/components/level-edit-form.tsx
 * Purpose: Small "Edit Level" form (inside a Modal): only the name can change.
 *          Building and code are shown read-only (unit numbers and the building stack depend on them).
 */
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import { cn } from "@/lib/utils";
import { updateLevel } from "../actions";
import { levelEditSchema, type LevelEditInput, type LevelEditValues } from "../schema";
import type { Level } from "../types";

type LevelEditFormProps = {
    level: Level;
    onCancel: () => void;
    onSaved: () => void;
};

export default function LevelEditForm({ level, onCancel, onSaved }: LevelEditFormProps) {
    // ---------- Form setup (filled from the level) ----------
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<LevelEditInput, unknown, LevelEditValues>({
        resolver: zodResolver(levelEditSchema),
        mode: "onChange",
        defaultValues: { name: level.name },
    });

    // "Save Changes" → Server Action; API error stays in the footer
    const onSubmit = async (values: LevelEditValues) => {
        const result = await updateLevel(level.id, values.name);
        if (!result.ok) {
            setError("root", { message: result.error });
            return;
        }
        onSaved();
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)}>
            <div className="space-y-5 p-6">
                {/* ---------- Read-only: building + code ---------- */}
                <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
                    <Field label="Building" htmlFor="building">
                        <input id="building" value={level.buildingName} readOnly className={cn(inputClass, "h-10 cursor-not-allowed bg-bg text-ink-3")} />
                    </Field>
                    <Field label="Code" htmlFor="code" hint="Can't be changed">
                        <input id="code" value={level.code ?? ""} readOnly className={cn(inputClass, "h-10 cursor-not-allowed bg-bg font-mono text-ink-3")} />
                    </Field>
                </div>

                {/* ---------- Name ---------- */}
                <Field label="Level Name" htmlFor="name" required error={errors.name?.message}>
                    <input id="name" {...register("name")} aria-invalid={!!errors.name} placeholder="e.g. Level 3" className={cn(inputClass, "h-10")} autoFocus />
                </Field>
            </div>

            {/* ---------- Footer ---------- */}
            <div className="flex items-center justify-end gap-2 border-t border-border bg-bg/60 px-6 py-4">
                {errors.root && (
                    <p role="alert" className="me-auto min-w-0 text-small text-danger">
                        {errors.root.message}
                    </p>
                )}
                <button type="button" onClick={onCancel} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                    Cancel
                </button>
                <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60"
                >
                    {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                    Save Changes
                </button>
            </div>
        </form>
    );
}
