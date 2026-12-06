"use client";
/**
 * File: features/locations/components/add-unit-button.tsx
 * Purpose: "Add Unit" button for the Units page — opens the Add Unit modal
 * and shows a green success message after units are created.
 */
import { useEffect, useState } from "react";
import { CheckCircle2, Plus } from "lucide-react";
import Modal from "@/components/ui/modal";
import UnitForm from "./unit-form";
import type { Building, Level, Unit } from "../types";

type AddUnitButtonProps = {
    buildings: Building[];
    levels: Level[];
    units: Unit[]; // existing units → the form continues their numbering
};

export default function AddUnitButton({ buildings, levels, units }: AddUnitButtonProps) {
    const [open, setOpen] = useState(false);
    const [message, setMessage] = useState<string | null>(null); // success message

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
                Add Unit
            </button>

            {/* The modal with the form (mounts only while open → starts empty with the latest numbers) */}
            <Modal open={open} onClose={() => setOpen(false)} icon={Plus} title="Add Unit" description="Create multiple units with bulk configuration and settings">
                {open && (
                    <UnitForm
                        buildings={buildings}
                        levels={levels}
                        units={units}
                        onCancel={() => setOpen(false)}
                        onCreated={(count) => {
                            setOpen(false);
                            setMessage(`${count} units created`);
                        }}
                    />
                )}
            </Modal>

            {/* Success toast (bottom corner) */}
            {message && (
                <div role="status" className="fixed end-6 bottom-6 z-50 flex items-center gap-2 rounded-control border border-success-line bg-success-soft px-4 py-3 text-small font-medium text-success-ink shadow-pop">
                    <CheckCircle2 className="size-4" />
                    {message}
                </div>
            )}
        </>
    );
}