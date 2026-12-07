"use client";
/**
 * File: features/maintenance/ppm/components/ppm-row-actions.tsx
 * Purpose: "⋯" menu for one plan row: Edit, Generate now, Pause / Resume, Delete (only plans without
 *          work orders — otherwise the API says "pause it instead"). Items are hidden by status and
 *          permission; the API checks everything again and its message is shown.
 */
import { useState } from "react";
import { CalendarClock, Pause, Pencil, Play, Trash2, Zap } from "lucide-react";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Modal from "@/components/ui/modal";
import RowMenu from "@/components/ui/row-menu";
import type { PpmFormOptions, PpmPermissions, PpmPlan } from "../types";
import PpmForm from "./ppm-form";
import PpmToast from "./ppm-toast";
import { usePpmCommands } from "./use-ppm-commands";

type PpmRowActionsProps = { plan: PpmPlan; options?: PpmFormOptions; today: string; can: PpmPermissions };

export default function PpmRowActions({ plan, options, today, can }: PpmRowActionsProps) {
    const cmd = usePpmCommands(plan.id);
    const [editing, setEditing] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const active = plan.status === "ACTIVE";

    return (
        <>
            <RowMenu
                items={[
                    { label: "Edit", icon: Pencil, onSelect: () => setEditing(true), hidden: !can.edit || !options },
                    { label: "Generate now", icon: Zap, onSelect: cmd.generate, hidden: !can.edit || !active || plan.ended },
                    { label: "Pause", icon: Pause, onSelect: cmd.pause, hidden: !can.edit || !active },
                    { label: "Resume", icon: Play, onSelect: cmd.resume, hidden: !can.edit || active },
                    {
                        label: "Delete",
                        icon: Trash2,
                        onSelect: () => {
                            setError(null);
                            setConfirmDelete(true);
                        },
                        danger: true,
                        hidden: !can.delete || plan.workOrderCount > 0,
                    },
                ]}
            />

            <ConfirmDialog
                open={confirmDelete}
                title="Delete PPM plan"
                message={
                    <>
                        Delete <span className="font-semibold text-ink">{plan.planNumber}</span> ({plan.title})? It has no work orders yet. This can&apos;t be undone.
                    </>
                }
                confirmLabel="Delete"
                pending={cmd.pending}
                error={error}
                onConfirm={() => cmd.remove((e) => (e ? setError(e) : setConfirmDelete(false)))}
                onClose={() => setConfirmDelete(false)}
            />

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
