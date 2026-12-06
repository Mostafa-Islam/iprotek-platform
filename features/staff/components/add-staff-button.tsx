"use client";
/**
 * File: features/staff/components/add-staff-button.tsx
 * Purpose: "Add Staff" button — opens the Add Staff modal and shows a success message
 *          with the employee ID the API gave.
 */
import { useEffect, useState } from "react";
import { CheckCircle2, HardHat, Plus } from "lucide-react";
import Modal from "@/components/ui/modal";
import type { Building } from "@/features/locations/types";
import StaffForm from "./staff-form";

export default function AddStaffButton({ buildings }: { buildings: Building[] }) {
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
                Add Staff
            </button>

            {/* The form mounts only while open → it always starts empty */}
            <Modal open={open} onClose={() => setOpen(false)} className="max-w-3xl" icon={HardHat} title="Add Staff" description="Technicians, security, cleaners and other employees who do the work">
                {open && (
                    <StaffForm
                        buildings={buildings}
                        onCancel={() => setOpen(false)}
                        onSaved={(values, employeeId) => {
                            setOpen(false);
                            setMessage(`${values.name} added as ${employeeId ?? "staff"}`);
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
