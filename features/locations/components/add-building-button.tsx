"use client";
/**
 * File: features/locations/components/add-building-button.tsx
 * Purpose: "Add Building" button for the Buildings page — opens the Add Building modal
 * and shows a success message after the building is created.
 */
import { useEffect, useState } from "react";
import { Building2, CheckCircle2, Plus } from "lucide-react";
import Modal from "@/components/ui/modal";
import BuildingForm from "./building-form";

export default function AddBuildingButton() {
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
            {/* Button in the page header */}
            <button
                type="button"
                onClick={() => setOpen(true)}
                className="inline-flex h-9 items-center gap-2 rounded-control bg-primary-600 px-4 font-medium text-white hover:bg-primary-700"
            >
                <Plus className="size-4" />
                Add Building
            </button>

            {/* Modal with the 4-step form */}
            <Modal open={open} onClose={() => setOpen(false)} className="max-w-6xl" icon={Building2} title="Add Building" description="Create a building with its levels and units in one go">
                <BuildingForm
                    onCancel={() => setOpen(false)}
                    onCreated={(values) => {
                        setOpen(false);
                        const units = values.levels.reduce((sum, l) => sum + l.parcel + l.utility + l.parking, 0);
                        setMessage(`${values.info.name} created with ${values.levels.length} levels and ${units} units (demo)`);
                    }}
                />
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