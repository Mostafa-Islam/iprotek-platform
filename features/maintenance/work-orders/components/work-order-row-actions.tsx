"use client";
/**
 * File: features/maintenance/work-orders/components/work-order-row-actions.tsx
 * Purpose: "⋯" menu for one work-order row: Edit (not when closed / cancelled), Cancel (with an optional
 *          reason), Delete (only open or cancelled ones). Items are hidden by status and permission;
 *          the API checks everything again and its message is shown.
 */
import { useState, useTransition } from "react";
import { Pencil, Trash2, Wrench, XCircle } from "lucide-react";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Modal from "@/components/ui/modal";
import RowMenu from "@/components/ui/row-menu";
import { deleteWorkOrder } from "../actions";
import { canMove, FINAL_STATUSES, STATUS_ACTIONS } from "../status";
import type { WorkOrder, WorkOrderFormOptions, WorkOrderPermissions } from "../types";
import StatusDialog from "./status-dialog";
import WorkOrderForm from "./work-order-form";

type WorkOrderRowActionsProps = { workOrder: WorkOrder; options: WorkOrderFormOptions; can: WorkOrderPermissions };

// The "Cancel" move (same as the detail page button)
const CANCEL = STATUS_ACTIONS.find((a) => a.key === "cancel")!;

export default function WorkOrderRowActions({ workOrder, options, can }: WorkOrderRowActionsProps) {
    const [editing, setEditing] = useState(false);
    const [cancelling, setCancelling] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    // Runs the delete inside a transition; shows the API error if it fails
    const remove = () =>
        startTransition(async () => {
            const result = await deleteWorkOrder(workOrder.id);
            if (!result.ok) return setError(result.error);
            setConfirmDelete(false);
        });

    const final = FINAL_STATUSES.includes(workOrder.status);
    // Open / cancelled, and not converted from a request (the requester follows it)
    const deletable = (workOrder.status === "OPEN" || workOrder.status === "CANCELLED") && !workOrder.request;

    return (
        <>
            <RowMenu
                items={[
                    { label: "Edit", icon: Pencil, onSelect: () => setEditing(true), hidden: !can.edit || final },
                    { label: "Cancel work order", icon: XCircle, onSelect: () => setCancelling(true), hidden: !can.edit || !canMove(workOrder.status, "CANCELLED") },
                    {
                        label: "Delete",
                        icon: Trash2,
                        onSelect: () => {
                            setError(null);
                            setConfirmDelete(true);
                        },
                        danger: true,
                        hidden: !can.delete || !deletable,
                    },
                ]}
            />

            <ConfirmDialog
                open={confirmDelete}
                title="Delete work order"
                message={
                    <>
                        Delete <span className="font-semibold text-ink">{workOrder.woNumber}</span> ({workOrder.title}) and its timeline? This can&apos;t be undone.
                    </>
                }
                confirmLabel="Delete"
                pending={pending}
                error={error}
                onConfirm={remove}
                onClose={() => setConfirmDelete(false)}
            />

            {/* Cancel with an optional reason */}
            <Modal open={cancelling} onClose={() => setCancelling(false)} className="max-w-xl" icon={XCircle} title="Cancel work order" description={workOrder.woNumber}>
                {cancelling && <StatusDialog workOrderId={workOrder.id} action={CANCEL} settings={options.settings} onCancel={() => setCancelling(false)} onDone={() => setCancelling(false)} />}
            </Modal>

            {/* Edit — mounts only while open */}
            <Modal open={editing} onClose={() => setEditing(false)} className="max-w-4xl" icon={Wrench} title="Edit Work Order" description={`${workOrder.woNumber} • ${workOrder.title}`}>
                {editing && <WorkOrderForm options={options} workOrder={workOrder} onCancel={() => setEditing(false)} onSaved={() => setEditing(false)} />}
            </Modal>
        </>
    );
}
