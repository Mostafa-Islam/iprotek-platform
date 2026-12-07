"use client";
/**
 * File: features/maintenance/work-orders/components/edit-work-order-button.tsx
 * Purpose: "Edit" button in the work-order detail header — opens the shared Add / Edit form.
 */
import { useState } from "react";
import { Pencil, Wrench } from "lucide-react";
import Modal from "@/components/ui/modal";
import type { WorkOrder, WorkOrderFormOptions } from "../types";
import WorkOrderForm from "./work-order-form";

type EditWorkOrderButtonProps = { workOrder: WorkOrder; options: WorkOrderFormOptions };

export default function EditWorkOrderButton({ workOrder, options }: EditWorkOrderButtonProps) {
    const [open, setOpen] = useState(false);

    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(true)}
                className="inline-flex h-10 items-center gap-2 rounded-control border border-border bg-surface px-4 font-medium text-ink-2 hover:bg-bg"
            >
                <Pencil className="size-4" />
                Edit
            </button>

            {/* Mounts only while open → always starts from the saved values */}
            <Modal open={open} onClose={() => setOpen(false)} className="max-w-4xl" icon={Wrench} title="Edit Work Order" description={`${workOrder.woNumber} • ${workOrder.title}`}>
                {open && <WorkOrderForm options={options} workOrder={workOrder} onCancel={() => setOpen(false)} onSaved={() => setOpen(false)} />}
            </Modal>
        </>
    );
}
