"use client";
/**
 * File: features/maintenance/work-orders/components/add-work-order-button.tsx
 * Purpose: "Add Work Order" button — opens the Add form and shows a success message with the
 *          WO number the API gave. "preset" pre-fills the place + asset (asset detail page).
 *          "defaultOpen" (from "?new=1") opens the form at once; closing it removes "new" from the URL.
 */
import { useEffect, useState } from "react";
import { CheckCircle2, Plus, Wrench } from "lucide-react";
import Modal from "@/components/ui/modal";
import { useOpenFromUrl } from "@/lib/use-open-from-url";
import type { WorkOrderPreset } from "../payload";
import type { WorkOrderFormOptions } from "../types";
import WorkOrderForm from "./work-order-form";

type AddWorkOrderButtonProps = { options: WorkOrderFormOptions; preset?: WorkOrderPreset; defaultOpen?: boolean; label?: string }; // label: asset page "New work order"

export default function AddWorkOrderButton({ options, preset, defaultOpen = false, label = "Add Work Order" }: AddWorkOrderButtonProps) {
    // defaultOpen = "?new=1" (dashboard quick action); closing removes it from the URL
    const { open, show, close } = useOpenFromUrl(defaultOpen);
    const [message, setMessage] = useState<string | null>(null);

    // Hide the success message after 4 seconds
    useEffect(() => {
        if (!message) return;
        const timer = setTimeout(() => setMessage(null), 4000);
        return () => clearTimeout(timer);
    }, [message]);

    return (
        <>
            <button
                type="button"
                onClick={show}
                className="inline-flex h-9 items-center gap-2 rounded-control bg-primary-600 px-4 font-medium text-white hover:bg-primary-700"
            >
                <Plus className="size-4" />
                {label}
            </button>

            {/* The form mounts only while open → it always starts empty */}
            <Modal open={open} onClose={close} className="max-w-4xl" icon={Wrench} title="Add Work Order" description="A job for your staff: what, where, who and by when">
                {open && (
                    <WorkOrderForm
                        options={options}
                        preset={preset}
                        onCancel={close}
                        onSaved={(values, woNumber) => {
                            close();
                            setMessage(`${woNumber ?? "Work order"} created: ${values.title}`);
                        }}
                    />
                )}
            </Modal>

            {/* Success toast */}
            {message && (
                <div role="status" className="fixed end-6 bottom-6 z-50 flex items-center gap-2 rounded-control border border-success-line bg-success-soft px-4 py-3 text-small font-medium text-success-ink shadow-pop">
                    <CheckCircle2 className="size-4" />
                    {message}
                </div>
            )}
        </>
    );
}
