"use client";
/**
 * File: features/maintenance/ppm/components/add-ppm-button.tsx
 * Purpose: "Add PPM Plan" button — opens the Add form and shows a success message with the PPM number
 *          the API gave. "preset" pre-fills the building + asset (asset detail page).
 */
import { useEffect, useState } from "react";
import { CalendarClock, CheckCircle2, Plus } from "lucide-react";
import Modal from "@/components/ui/modal";
import type { PpmPreset } from "../payload";
import type { PpmFormOptions } from "../types";
import PpmForm from "./ppm-form";

type AddPpmButtonProps = { options: PpmFormOptions; today: string; preset?: PpmPreset };

export default function AddPpmButton({ options, today, preset }: AddPpmButtonProps) {
    const [open, setOpen] = useState(false);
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
                onClick={() => setOpen(true)}
                className="inline-flex h-9 items-center gap-2 rounded-control bg-primary-600 px-4 font-medium text-white hover:bg-primary-700"
            >
                <Plus className="size-4" />
                Add PPM Plan
            </button>

            {/* The form mounts only while open → it always starts empty */}
            <Modal open={open} onClose={() => setOpen(false)} className="max-w-4xl" icon={CalendarClock} title="Add PPM Plan" description="Recurring maintenance that creates work orders on a schedule">
                {open && (
                    <PpmForm
                        options={options}
                        today={today}
                        preset={preset}
                        onCancel={() => setOpen(false)}
                        onSaved={(values, planNumber) => {
                            setOpen(false);
                            setMessage(`${planNumber ?? "Plan"} created: ${values.title}`);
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
