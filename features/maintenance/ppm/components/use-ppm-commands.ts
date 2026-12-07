"use client";
/**
 * File: features/maintenance/ppm/components/use-ppm-commands.ts
 * Purpose: Shared logic of the plan buttons (detail header) and the "⋯" row menu:
 *          pause / resume / generate now / delete inside a transition, with a result message
 *          ("WO-000123 created", the API error, or what the generator skipped).
 */
import { useEffect, useState, useTransition } from "react";
import { formatDate } from "@/lib/format";
import { deletePpmPlan, generatePpmNow, pausePpmPlan, resumePpmPlan } from "../actions";

export type PpmMessage = { tone: "success" | "danger"; text: string };

export function usePpmCommands(planId: string) {
    const [pending, startTransition] = useTransition();
    const [message, setMessage] = useState<PpmMessage | null>(null);

    // Hide a message after 6 seconds
    useEffect(() => {
        if (!message) return;
        const timer = setTimeout(() => setMessage(null), 6000);
        return () => clearTimeout(timer);
    }, [message]);

    const fail = (error: string) => setMessage({ tone: "danger", text: error });

    return {
        pending,
        message,
        clearMessage: () => setMessage(null),
        pause: () =>
            startTransition(async () => {
                const r = await pausePpmPlan(planId);
                setMessage(r.ok ? { tone: "success", text: "Plan paused — no new work orders until you resume it" } : { tone: "danger", text: r.error });
            }),
        resume: () =>
            startTransition(async () => {
                const r = await resumePpmPlan(planId);
                setMessage(r.ok ? { tone: "success", text: `Plan resumed — next due ${formatDate(r.data.nextDueDate)}` } : { tone: "danger", text: r.error });
            }),
        generate: () =>
            startTransition(async () => {
                const r = await generatePpmNow(planId);
                if (!r.ok) return fail(r.error);
                const made = r.data.workOrders;
                setMessage(
                    made.length
                        ? { tone: "success", text: `${made.join(", ")} created` + (r.data.note ? ` · ${r.data.note}` : "") }
                        : { tone: "danger", text: r.data.note ?? "No work order was created" }
                );
            }),
        // done(null) when deleted (the dialog closes), done(error) with the API message otherwise
        remove: (done: (error: string | null) => void) =>
            startTransition(async () => {
                const r = await deletePpmPlan(planId);
                done(r.ok ? null : r.error);
            }),
    };
}
