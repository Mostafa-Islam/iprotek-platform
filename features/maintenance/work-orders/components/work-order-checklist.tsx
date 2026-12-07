"use client";
/**
 * File: features/maintenance/work-orders/components/work-order-checklist.tsx
 * Purpose: Checklist card of the work-order page (items copied from the PPM plan). Staff with
 *          work-orders.edit tick items while the work order is open / in progress / on hold;
 *          each ticked item shows who and when. All items must be ticked before "Complete"
 *          (the button is disabled, and the API refuses with 400 anyway).
 */
import { useState, useTransition } from "react";
import { ListChecks, Loader2 } from "lucide-react";
import FormattedDate from "@/components/ui/formatted-date";
import SectionCard from "@/components/ui/section-card";
import { cn } from "@/lib/utils";
import { setWorkOrderTask } from "../actions";
import type { WorkOrderTask } from "../types";

type WorkOrderChecklistProps = { workOrderId: string; tasks: WorkOrderTask[]; editable: boolean };

export default function WorkOrderChecklist({ workOrderId, tasks, editable }: WorkOrderChecklistProps) {
    const [busy, setBusy] = useState<string | null>(null); // item being saved
    const [error, setError] = useState<string | null>(null);
    const [, startTransition] = useTransition();
    const done = tasks.filter((t) => t.done).length;

    // Saves one tick; the page reloads with the new state (who / when)
    const toggle = (task: WorkOrderTask) =>
        startTransition(async () => {
            setBusy(task.id);
            setError(null);
            const result = await setWorkOrderTask(workOrderId, task.id, !task.done);
            if (!result.ok) setError(result.error);
            setBusy(null);
        });

    return (
        <SectionCard icon={ListChecks} title={`Checklist (${done}/${tasks.length})`} description={done === tasks.length ? "All items ticked" : "Tick every item before completing"}>
            {/* Progress bar */}
            <div className="mb-4 h-2 overflow-hidden rounded-full bg-bg">
                <div className="h-full rounded-full bg-success transition-all" style={{ width: `${tasks.length ? (done / tasks.length) * 100 : 0}%` }} />
            </div>

            <ul className="space-y-1">
                {tasks.map((t) => (
                    <li key={t.id}>
                        <label className={cn("flex items-start gap-3 rounded-control px-2 py-2", editable && "cursor-pointer hover:bg-primary-50")}>
                            {busy === t.id ? (
                                <Loader2 className="mt-0.5 size-4 shrink-0 animate-spin text-primary-600" />
                            ) : (
                                <input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-success" checked={t.done} disabled={!editable || !!busy} onChange={() => toggle(t)} />
                            )}
                            <span className="min-w-0 flex-1">
                                <span className={cn("block text-ink", t.done && "text-ink-3 line-through")}>{t.title}</span>
                                {t.done && t.doneAt && (
                                    <span className="block text-caption text-ink-3">
                                        {t.doneByName ?? "Someone"} · <FormattedDate value={t.doneAt} time />
                                    </span>
                                )}
                            </span>
                        </label>
                    </li>
                ))}
            </ul>
            {error && (
                <p role="alert" className="mt-3 text-small font-medium text-danger">
                    {error}
                </p>
            )}
        </SectionCard>
    );
}
