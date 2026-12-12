"use client";
/**
 * File: features/maintenance/work-orders/components/status-actions.tsx
 * Purpose: Status buttons of the work-order detail header — Start, Hold, Resume, Complete,
 *          Close / Approve, Reopen, Cancel — shown by the current status and the user's permissions
 *          (edit; Close also needs approve). Start / Resume run at once; the others open StatusDialog.
 *          Complete is disabled while checklist items are unticked, or — setting "Require an after photo to
 *          complete" — while there is no After photo. Cancel warns that issued parts go back to stock.
 *          Start / Resume with a tenant visit that isn't confirmed (Step 35) → "Start anyway?" first (a warning, never a
 *          block — the technician may already be inside with the resident).
 */
import { useState, useTransition } from "react";
import { CheckCheck, CircleCheck, Loader2, Pause, Play, RotateCcw, XCircle, type LucideIcon } from "lucide-react";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Modal from "@/components/ui/modal";
import type { WorkOrderSettings } from "@/features/settings/schema";
import { cn } from "@/lib/utils";
import { changeWorkOrderStatus } from "../actions";
import { STATUS_ACTIONS, type StatusAction } from "../status";
import type { WorkOrderPermissions, WorkOrderStatus } from "../types";
import StatusDialog from "./status-dialog";

// Icon of each button
const ICON: Record<StatusAction["key"], LucideIcon> = {
    start: Play,
    resume: Play,
    hold: Pause,
    complete: CircleCheck,
    close: CheckCheck,
    reopen: RotateCcw,
    cancel: XCircle,
};

type StatusActionsProps = {
    workOrderId: string;
    woNumber: string;
    status: WorkOrderStatus;
    settings: WorkOrderSettings;
    can: WorkOrderPermissions;
    openTasks?: number; // unticked checklist items → "Complete" disabled
    partsToReturn?: number; // part lines still issued (shown in the Cancel dialog)
    afterPhotos?: number; // AFTER photos (setting requireAfterPhotoOnComplete)
    visitWarning?: string | null; // the open tenant visit isn't confirmed (startWarning) → asked before Start / Resume
};

export default function StatusActions({ workOrderId, woNumber, status, settings, can, openTasks = 0, partsToReturn = 0, afterPhotos = 0, visitWarning = null }: StatusActionsProps) {
    const [dialog, setDialog] = useState<StatusAction | null>(null);
    const [warnFor, setWarnFor] = useState<StatusAction | null>(null); // Start / Resume waiting for "Start anyway"
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    // Buttons for this status that the user may use
    const actions = STATUS_ACTIONS.filter((a) => a.from.includes(status) && can.edit && (!a.approve || can.approve));
    if (actions.length === 0) return null;

    // Start / Resume: no input needed
    const runNow = (a: StatusAction) =>
        startTransition(async () => {
            setError(null);
            const result = await changeWorkOrderStatus(workOrderId, { status: a.to });
            if (!result.ok) setError(result.error);
            setWarnFor(null);
        });

    // Start / Resume: an unconfirmed tenant visit asks first
    const start = (a: StatusAction) => (visitWarning && (a.key === "start" || a.key === "resume") ? setWarnFor(a) : runNow(a));

    return (
        <>
            <div className="flex flex-wrap items-center gap-2">
                {actions.map((a) => {
                    const Icon = ICON[a.key];
                    // The main move of each status is the blue button; cancel is red; others outlined
                    const main = a.key === "start" || a.key === "resume" || a.key === "complete" || a.key === "close";
                    // Checklist not finished / no after photo (setting) → can't complete (the API checks it too)
                    const blockReason =
                        a.key !== "complete" ? null
                        : openTasks > 0 ? `Tick all checklist items first (${openTasks} left)`
                        : settings.requireAfterPhotoOnComplete && afterPhotos === 0 ? "Add an after photo first (Photos → Add photos)"
                        : null;
                    const blocked = !!blockReason;
                    return (
                        <button
                            key={a.key}
                            type="button"
                            title={blockReason ?? undefined}
                            disabled={pending || blocked}
                            onClick={() => (a.dialog ? setDialog(a) : start(a))}
                            className={cn(
                                "inline-flex h-10 items-center gap-2 rounded-control px-4 font-medium disabled:opacity-60",
                                main && "bg-primary-600 text-white hover:bg-primary-700",
                                a.danger && "border border-danger-line bg-surface text-danger-ink hover:bg-danger-soft",
                                !main && !a.danger && "border border-border bg-surface text-ink-2 hover:bg-bg"
                            )}
                        >
                            {pending && !a.dialog ? <Loader2 className="size-4 animate-spin" /> : <Icon className="size-4" />}
                            {a.label}
                        </button>
                    );
                })}
            </div>

            {/* Error from Start / Resume */}
            {error && (
                <p role="alert" className="fixed end-6 bottom-6 z-50 rounded-control border border-danger-line bg-danger-soft px-4 py-3 text-small font-medium text-danger-ink shadow-pop">
                    {error}
                    <button type="button" onClick={() => setError(null)} className="ms-3 underline">Close</button>
                </p>
            )}

            {/* Unconfirmed tenant visit → "Start anyway?" */}
            <ConfirmDialog
                open={!!warnFor}
                title="Visit not confirmed"
                message={<p>{visitWarning} Start the work order anyway?</p>}
                confirmLabel={warnFor?.key === "resume" ? "Resume anyway" : "Start anyway"}
                pending={pending}
                onConfirm={() => warnFor && runNow(warnFor)}
                onClose={() => setWarnFor(null)}
            />

            {/* Notes / labor / signature first — mounts only while open */}
            <Modal open={!!dialog} onClose={() => setDialog(null)} className="max-w-xl" icon={dialog ? ICON[dialog.key] : Play} title={dialog?.label ?? ""} description={woNumber}>
                {dialog && <StatusDialog workOrderId={workOrderId} action={dialog} settings={settings} partsToReturn={partsToReturn} onCancel={() => setDialog(null)} onDone={() => setDialog(null)} />}
            </Modal>
        </>
    );
}
