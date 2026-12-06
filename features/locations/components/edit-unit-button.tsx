"use client";
/**
 * File: features/locations/components/edit-unit-button.tsx
 * Purpose: "Edit" button for the unit detail page header — opens the Edit Unit
 *          modal and shows a success message after saving.
 */
import { useEffect, useState } from "react";
import { CheckCircle2, DoorOpen, Pencil } from "lucide-react";
import Modal from "@/components/ui/modal";
import type { Unit } from "../types";
import UnitEditForm from "./unit-edit-form";

export default function EditUnitButton({ unit }: { unit: Unit }) {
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
            {/* Button in the detail header (same look as the old placeholder) */}
            <button
                type="button"
                onClick={() => setOpen(true)}
                className="inline-flex h-9 items-center gap-2 rounded-control bg-primary-600 px-4 font-medium text-white hover:bg-primary-700"
            >
                <Pencil className="size-4" />
                Edit
            </button>

            {/* The form mounts only while open → it always starts from the latest saved data */}
            <Modal open={open} onClose={() => setOpen(false)} className="max-w-xl" icon={DoorOpen} title="Edit Unit" description={`${unit.buildingName} • ${unit.levelName}`}>
                {open && (
                    <UnitEditForm
                        unit={unit}
                        onCancel={() => setOpen(false)}
                        onSaved={(values) => {
                            setOpen(false);
                            setMessage(`${values.number} saved`);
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
