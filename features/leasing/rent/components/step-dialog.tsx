"use client";
/**
 * File: features/leasing/rent/components/step-dialog.tsx
 * Purpose: One dialog for every small money step (Step 39): deposit / clear / bounce / replace a cheque, void, waive, receive
 *          a deposit, refund, approve… The fields are data (schema.ts StepField); run() calls the Server Action with the
 *          typed values; the API's message is shown in the footer. Also the shared footer and button styles of the rent forms.
 */
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import Modal from "@/components/ui/modal";
import { cn } from "@/lib/utils";
import { stepSchema, type StepField } from "../schema";

// What a Server Action returns (client components never import lib/api.ts, not even for a type)
export type ActionResult = { ok: true } | { ok: false; error: string };

export const SMALL_BUTTON = "inline-flex h-9 items-center gap-2 rounded-control border border-border bg-surface px-4 text-small font-medium text-ink-2 hover:bg-bg";
export const SMALL_MAIN_BUTTON = "inline-flex h-9 items-center gap-2 rounded-control bg-primary-600 px-4 text-small font-medium text-white hover:bg-primary-700";

// ---------- Footer: API error, Back, the action ----------

export function FormFooter({ error, pending, label, danger, onClose }: { error?: string; pending: boolean; label: string; danger?: boolean; onClose: () => void }) {
    return (
        <div className="flex items-center justify-end gap-2 border-t border-border bg-bg/60 px-6 py-4">
            {error && <p role="alert" className="me-auto text-small font-medium text-danger">{error}</p>}
            <button type="button" onClick={onClose} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                Back
            </button>
            <button type="submit" disabled={pending} className={cn("inline-flex h-10 items-center gap-2 rounded-control px-5 font-medium text-white disabled:opacity-60", danger ? "bg-danger hover:opacity-90" : "bg-primary-600 hover:bg-primary-700")}>
                {pending && <Loader2 className="size-4 animate-spin" />}
                {label}
            </button>
        </div>
    );
}

// ---------- The dialog ----------

export type Step = {
    title: string;
    summary: string; // what it acts on
    text?: string; // what will happen
    fields: StepField[];
    confirmLabel: string;
    danger?: boolean;
    run: (values: Record<string, string>) => Promise<ActionResult>;
};

export default function StepDialog({ step, onClose, onDone }: { step: Step | null; onClose: () => void; onDone?: () => void }) {
    return (
        <Modal open={!!step} onClose={onClose} className="max-w-lg" title={step?.title ?? ""} description={step?.summary}>
            {step && <StepForm step={step} onClose={onClose} onDone={onDone} />}
        </Modal>
    );
}

function StepForm({ step, onClose, onDone }: { step: Step; onClose: () => void; onDone?: () => void }) {
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<Record<string, string>>({ resolver: zodResolver(stepSchema(step.fields)), defaultValues: Object.fromEntries(step.fields.map((f) => [f.name, f.value ?? ""])) });

    const onSubmit = async (values: Record<string, string>) => {
        const trimmed = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v.trim()]));
        const result = await step.run(trimmed);
        if (!result.ok) return setError("root", { message: result.error });
        onClose();
        onDone?.();
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex min-h-0 flex-col">
            <div className="space-y-4 overflow-y-auto p-6">
                {step.text && <p className="text-small text-ink-2">{step.text}</p>}
                {step.fields.map((f) => (
                    <Field key={f.name} label={f.label} htmlFor={f.name} required={f.required} error={errors[f.name]?.message} hint={f.hint}>
                        {f.type === "textarea" ? (
                            <textarea id={f.name} rows={3} {...register(f.name)} aria-invalid={!!errors[f.name]} className={cn(inputClass, "py-2")} />
                        ) : f.type === "select" ? (
                            <select id={f.name} {...register(f.name)} aria-invalid={!!errors[f.name]} className={cn(inputClass, "h-10")}>
                                <option value="">Select…</option>
                                {f.options?.map((o) => (
                                    <option key={o.value} value={o.value}>
                                        {o.label}
                                    </option>
                                ))}
                            </select>
                        ) : (
                            <input
                                id={f.name}
                                type={f.type === "date" ? "date" : "text"}
                                inputMode={f.type === "money" ? "decimal" : undefined}
                                max={f.max}
                                {...register(f.name)}
                                aria-invalid={!!errors[f.name]}
                                className={cn(inputClass, "h-10")}
                            />
                        )}
                    </Field>
                ))}
            </div>
            <FormFooter error={errors.root?.message} pending={isSubmitting} label={step.confirmLabel} danger={step.danger} onClose={onClose} />
        </form>
    );
}
