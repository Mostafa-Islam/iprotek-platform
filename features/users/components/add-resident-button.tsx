"use client";
/**
 * File: features/users/components/add-resident-button.tsx
 * Purpose: "Add User" button — opens the Add User (resident) modal and shows a success message.
 *          With "presetUnit" (unit detail page) the new user goes to that unit.
 */
import { useEffect, useState } from "react";
import { CheckCircle2, Plus, UserPlus } from "lucide-react";
import Modal from "@/components/ui/modal";
import type { PresetUnit } from "../payload";
import { RESIDENT_TYPE_INFO } from "../types";
import ResidentForm, { type LocationLists } from "./resident-form";

type AddResidentButtonProps = LocationLists & { presetUnit?: PresetUnit };

export default function AddResidentButton({ buildings, levels, units, presetUnit }: AddResidentButtonProps) {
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
                Add User
            </button>

            {/* The form mounts only while open → it always starts empty */}
            <Modal open={open} onClose={() => setOpen(false)} className="max-w-5xl" icon={UserPlus} title="Add User" description="Add an owner, tenant or member to a unit">
                {open && (
                    <ResidentForm
                        buildings={buildings}
                        levels={levels}
                        units={units}
                        presetUnit={presetUnit}
                        onCancel={() => setOpen(false)}
                        onSaved={(values) => {
                            setOpen(false);
                            setMessage(`${values.name} added as ${RESIDENT_TYPE_INFO[values.type].label}`);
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
