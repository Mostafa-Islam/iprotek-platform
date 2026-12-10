"use client";
/**
 * File: features/maintenance/work-orders/components/activity-timeline.tsx
 * Purpose: Right side of the work-order page — the Activity timeline (created, updates, status
 *          changes, assignments, asset automation by "System", comments) + a comment box.
 *          Commenting needs only work-orders.view (the API's data scope decides which work orders).
 */
import FormattedDate from "@/components/ui/formatted-date";
import { useState, useTransition } from "react";
import { ArrowRightLeft, Camera, History, Loader2, MessageSquare, Pencil, PlusCircle, Send, Users, type LucideIcon } from "lucide-react";
import { inputClass } from "@/components/ui/form/field";
import { cn } from "@/lib/utils";
import { addWorkOrderComment } from "../actions";
import type { WorkOrderActivity } from "../types";

// Icon + color per activity type
const LOOK: Record<WorkOrderActivity["type"], { icon: LucideIcon; className: string }> = {
    CREATED: { icon: PlusCircle, className: "bg-primary-50 text-primary-600" },
    UPDATED: { icon: Pencil, className: "bg-bg text-ink-2" },
    STATUS_CHANGED: { icon: ArrowRightLeft, className: "bg-warning-soft text-warning-ink" },
    ASSIGNED: { icon: Users, className: "bg-indigo-soft text-indigo" },
    COMMENT: { icon: MessageSquare, className: "bg-teal-soft text-teal" },
    PHOTO: { icon: Camera, className: "bg-purple-soft text-purple" }, // photos added / removed (Step 29)
};

type ActivityTimelineProps = { workOrderId: string; activity: WorkOrderActivity[] };

export default function ActivityTimeline({ workOrderId, activity }: ActivityTimelineProps) {
    const [message, setMessage] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    // Post the comment; the page reloads with the new row
    const post = () =>
        startTransition(async () => {
            setError(null);
            const result = await addWorkOrderComment(workOrderId, message.trim());
            if (!result.ok) return setError(result.error);
            setMessage("");
        });

    return (
        <section className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
            {/* Header */}
            <div className="flex items-center gap-3 border-b border-border bg-primary-50/50 px-5 py-4">
                <span className="grid size-9 place-items-center rounded-control bg-primary-600 text-white">
                    <History className="size-4" />
                </span>
                <h2 className="font-semibold text-ink">Activity</h2>
            </div>

            {/* ---------- Comment box ---------- */}
            <div className="space-y-2 border-b border-border p-5">
                <textarea
                    aria-label="Comment"
                    rows={2}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Write a comment for the team…"
                    maxLength={2000}
                    className={cn(inputClass, "py-2")}
                />
                <div className="flex items-center justify-end gap-2">
                    {error && <p role="alert" className="me-auto text-small text-danger">{error}</p>}
                    <button
                        type="button"
                        onClick={post}
                        disabled={pending || !message.trim()}
                        className="inline-flex h-9 items-center gap-2 rounded-control bg-primary-600 px-4 font-medium text-white hover:bg-primary-700 disabled:opacity-60"
                    >
                        {pending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4 rtl:rotate-180" />}
                        Comment
                    </button>
                </div>
            </div>

            {/* ---------- Timeline (newest first) ---------- */}
            <ol className="space-y-4 p-5">
                {[...activity].reverse().map((a) => {
                    const look = LOOK[a.type];
                    return (
                        <li key={a.id} className="flex gap-3">
                            <span className={cn("grid size-8 shrink-0 place-items-center rounded-full", look.className)}>
                                <look.icon className="size-4" />
                            </span>
                            <div className="min-w-0">
                                <p className={cn("whitespace-pre-line text-small", a.type === "COMMENT" ? "rounded-control bg-bg px-3 py-2 text-ink" : "text-ink-2")}>{a.message}</p>
                                <p className="mt-0.5 text-caption text-ink-3">
                                    {a.actorName} • <FormattedDate value={a.createdAt} time />
                                </p>
                            </div>
                        </li>
                    );
                })}
            </ol>
        </section>
    );
}
