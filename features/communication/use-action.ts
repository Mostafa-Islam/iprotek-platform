"use client";
/**
 * File: features/communication/use-action.ts
 * Purpose: Runs a Server Action inside a transition for the module's buttons and dialogs: pending = spinner, error = the API's message,
 *          "then" runs on success only.
 */
import { useState, useTransition } from "react";

type Result<T> = { ok: true; data: T } | { ok: false; error: string };

export function useAction() {
    const [pending, startTransition] = useTransition();
    const [error, setError] = useState<string | null>(null);

    const run = <T,>(action: () => Promise<Result<T>>, then?: (data: T) => void) =>
        startTransition(async () => {
            setError(null);
            const result = await action();
            if (!result.ok) return setError(result.error);
            then?.(result.data);
        });

    return { pending, error, setError, run };
}
