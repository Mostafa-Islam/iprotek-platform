"use client";
/**
 * File: lib/use-action.ts
 * Purpose: Runs a Server Action inside a transition for buttons and dialogs (core, Step 43; any module may use it): pending = spinner,
 *          error = the API's message, "then" runs on success only.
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
