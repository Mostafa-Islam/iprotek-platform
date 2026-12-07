"use client";
/**
 * File: features/maintenance/ppm/components/ppm-header-actions.tsx
 * Purpose: Buttons of the plan detail header: Generate now (active plans), Pause / Resume, Edit.
 *          Shown by permission (ppm.edit); the API checks everything again.
 */
import { useState } from "react";
import { CalendarClock, Loader2, Pause, Pencil, Play, Zap } from "lucide-react";
import Modal from "@/components/ui/modal";
import type { PpmFormOptions, PpmPlan } from "../types";
import PpmForm from "./ppm-form";
import PpmToast from "./ppm-toast";
import { usePpmCommands } from "./use-ppm-commands";

type PpmHeaderActionsProps = { plan: PpmPlan; options?: PpmFormOptions; today: string };

const outline = "inline-flex h-10 items-center gap-2 rounded-control border border-border bg-surface px-4 font-medium text-ink-2 hover:bg-bg disabled:opacity-60";

export default function PpmHeaderActions({ plan, options, today }: PpmHeaderActionsProps) {
    const cmd = usePpmCommands(plan.id);
    const [editing, setEditing] = useState(false);
    const active = plan.status === "ACTIVE";

    return (
        <>
            <div className="flex flex-wrap items-center gap-2">
                {/* Next due date's work order(s) right away */}
                {active && !plan.ended && (
                    <button type="button" disabled={cmd.pending} onClick={cmd.generate} className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-4 font-medium text-white hover:bg-primary-700 disabled:opacity-60">
                        {cmd.pending ? <Loader2 className="size-4 animate-spin" /> : <Zap className="size-4" />}
                        Generate now
                    </button>
                )}
                {active ? (
                    <button type="button" disabled={cmd.pending} onClick={cmd.pause} className={outline}>
                        <Pause className="size-4" />
                        Pause
                    </button>
                ) : (
                    <button type="button" disabled={cmd.pending} onClick={cmd.resume} className={outline}>
                        <Play className="size-4" />
                        Resume
                    </button>
                )}
                {options && (
                    <button type="button" onClick={() => setEditing(true)} className={outline}>
                        <Pencil className="size-4" />
                        Edit
                    </button>
                )}
            </div>

            {/* Edit — mounts only while open */}
            {options && (
                <Modal open={editing} onClose={() => setEditing(false)} className="max-w-4xl" icon={CalendarClock} title="Edit PPM Plan" description={`${plan.planNumber} • ${plan.title}`}>
                    {editing && <PpmForm options={options} today={today} plan={plan} onCancel={() => setEditing(false)} onSaved={() => setEditing(false)} />}
                </Modal>
            )}

            <PpmToast message={cmd.message} onClose={cmd.clearMessage} />
        </>
    );
}
