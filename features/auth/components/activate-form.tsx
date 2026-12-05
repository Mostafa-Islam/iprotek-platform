"use client";
/**
 * File: features/auth/components/activate-form.tsx
 * Purpose: "Set your password" form for a new admin (from the activation link).
 */
import { useActionState } from "react";
import { KeyRound, Loader2 } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import { cn } from "@/lib/utils";
import { activate, type ActivateState } from "../actions";

export default function ActivateForm({ token }: { token: string }) {
    const [state, formAction, pending] = useActionState<ActivateState, FormData>(activate, {});

    return (
        <form action={formAction} className="space-y-4">
            {/* The token travels with the form (not shown) */}
            <input type="hidden" name="token" value={token} />

            {state.error && (
                <p role="alert" className="rounded-control border border-danger-line bg-danger-soft px-3 py-2 text-small font-medium text-danger-ink">
                    {state.error}
                </p>
            )}

            <Field label="New password" htmlFor="password" required hint="At least 8 characters, with a letter and a number">
                <input id="password" name="password" type="password" autoComplete="new-password" required className={cn(inputClass, "h-10")} />
            </Field>

            <Field label="Confirm password" htmlFor="confirm" required>
                <input id="confirm" name="confirm" type="password" autoComplete="new-password" required className={cn(inputClass, "h-10")} />
            </Field>

            <button
                type="submit"
                disabled={pending}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-control bg-primary-600 font-medium text-white hover:bg-primary-700 disabled:opacity-60"
            >
                {pending ? <Loader2 className="size-4 animate-spin" /> : <KeyRound className="size-4" />}
                Activate account
            </button>
        </form>
    );
}