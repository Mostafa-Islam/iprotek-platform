"use client";
/**
 * File: features/maintenance/ppm/components/run-scheduler-button.tsx
 * Purpose: TESTING ONLY — "Run scheduler" with an "as of" date: creates the work orders that would be
 *          due on that day (for the plans in your scope). Shown only when the API runs with
 *          PPM_ALLOW_ASOF=true (GET /ppm → allowAsOf). Running with a future date moves those plans on for good.
 */
import { useState, useTransition } from "react";
import { FlaskConical, Loader2 } from "lucide-react";
import { inputClass } from "@/components/ui/form/field";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { runPpmScheduler } from "../actions";
import PpmToast from "./ppm-toast";
import type { PpmMessage } from "./use-ppm-commands";

export default function RunSchedulerButton({ today }: { today: string }) {
    const [asOf, setAsOf] = useState(today);
    const [message, setMessage] = useState<PpmMessage | null>(null);
    const [pending, startTransition] = useTransition();

    const run = () =>
        startTransition(async () => {
            const r = await runPpmScheduler(asOf);
            if (!r.ok) return setMessage({ tone: "danger", text: r.error });
            const made = r.data.workOrders;
            setMessage({
                tone: "success",
                text: made.length ? `As of ${formatDate(r.data.asOf)}: ${made.length} work order(s) from ${r.data.plans} plan(s) — ${made.join(", ")}` : `As of ${formatDate(r.data.asOf)}: nothing due`,
            });
        });

    return (
        <>
            <div className="inline-flex items-center gap-1 rounded-control border border-dashed border-warning-line bg-warning-soft/50 p-1" title="Testing only (PPM_ALLOW_ASOF=true)">
                <input type="date" aria-label="Run as of" value={asOf} onChange={(e) => setAsOf(e.target.value)} className={cn(inputClass, "h-8 w-36 bg-surface")} />
                <button type="button" disabled={pending || !asOf} onClick={run} className="inline-flex h-8 items-center gap-1.5 rounded-control px-2 text-small font-medium text-warning-ink hover:bg-warning-soft disabled:opacity-60">
                    {pending ? <Loader2 className="size-4 animate-spin" /> : <FlaskConical className="size-4" />}
                    Run scheduler
                </button>
            </div>
            <PpmToast message={message} onClose={() => setMessage(null)} />
        </>
    );
}
