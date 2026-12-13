"use client";
/**
 * File: features/leasing/components/text-step-dialog.tsx
 * Purpose: Modal body for a leasing step that takes a short text — a reason (reject / withdraw / mark lost, at least
 *          `min` characters, same as the API) or an optional note (approve). The API checks the flow; its message is
 *          shown in the footer.
 */
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import { cn } from "@/lib/utils";
import { textFormSchema, type TextFormValues } from "../schema";

// What a Server Action returns (client components never import lib/api.ts, not even for a type)
export type StepResult = { ok: true } | { ok: false; error: string };

type TextStepDialogProps = {
    summary: string; // what the step acts on ("OFR-000004 · U-0301 · QAR 8,500.00 / month")
    field: string; // "Reason" / "Note"
    hint?: string;
    min: number; // 0 = optional
    confirmLabel: string;
    danger?: boolean;
    run: (text: string) => Promise<StepResult>;
    onClose: () => void;
};

export default function TextStepDialog({ summary, field, hint, min, confirmLabel, danger, run, onClose }: TextStepDialogProps) {
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<TextFormValues>({ resolver: zodResolver(textFormSchema(min)), defaultValues: { text: "" } });

    const onSubmit = async (v: TextFormValues) => {
        const result = await run(v.text.trim());
        if (!result.ok) return setError("root", { message: result.error });
        onClose();
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col">
            <div className="space-y-4 p-6">
                <p className="text-small text-ink-2">{summary}</p>
                <Field label={field} htmlFor="text" required={min > 0} error={errors.text?.message} hint={hint}>
                    <textarea id="text" rows={3} {...register("text")} aria-invalid={!!errors.text} className={cn(inputClass, "py-2")} />
                </Field>
            </div>

            {/* ---------- Footer ---------- */}
            <div className="flex items-center justify-end gap-2 border-t border-border bg-bg/60 px-6 py-4">
                {errors.root && <p role="alert" className="me-auto text-small font-medium text-danger">{errors.root.message}</p>}
                <button type="button" onClick={onClose} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                    Back
                </button>
                <button
                    type="submit"
                    disabled={isSubmitting}
                    className={cn("inline-flex h-10 items-center gap-2 rounded-control px-5 font-medium text-white disabled:opacity-60", danger ? "bg-danger hover:opacity-90" : "bg-primary-600 hover:bg-primary-700")}
                >
                    {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                    {confirmLabel}
                </button>
            </div>
        </form>
    );
}
