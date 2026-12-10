"use client";
/**
 * File: features/auth/components/login-form.tsx
 * Purpose: Email + password form. Sends to the login Server Action
 *          and shows its error message. "next" (from /login?next=…) goes along in a hidden field;
 *          the action follows it only when it is a safe same-site path.
 */
import { useActionState } from "react";
import { Loader2, LogIn } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import { cn } from "@/lib/utils";
import { login, type LoginState } from "../actions";

export default function LoginForm({ next }: { next?: string }) {
    // state = last result of login(); pending = request in progress
    const [state, formAction, pending] = useActionState<LoginState, FormData>(login, {});

    return (
        <form action={formAction} className="space-y-4">
            {/* Page to open after login (checked by the action) */}
            {next && <input type="hidden" name="next" value={next} />}

            {/* Error from the last attempt */}
            {state.error && (
                <p role="alert" className="rounded-control border border-danger-line bg-danger-soft px-3 py-2 text-small font-medium text-danger-ink">
                    {state.error}
                </p>
            )}

            <Field label="Email" htmlFor="email" required>
                {/* defaultValue keeps the email after a failed attempt */}
                <input id="email" name="email" type="email" autoComplete="email" defaultValue={state.email} required className={cn(inputClass, "h-10")} />
            </Field>

            <Field label="Password" htmlFor="password" required>
                <input id="password" name="password" type="password" autoComplete="current-password" required className={cn(inputClass, "h-10")} />
            </Field>

            <button
                type="submit"
                disabled={pending}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-control bg-primary-600 font-medium text-white hover:bg-primary-700 disabled:opacity-60"
            >
                {pending ? <Loader2 className="size-4 animate-spin" /> : <LogIn className="size-4" />}
                Sign in
            </button>
        </form>
    );
}