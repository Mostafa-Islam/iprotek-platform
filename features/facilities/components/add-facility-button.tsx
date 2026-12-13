"use client";
/**
 * File: features/facilities/components/add-facility-button.tsx
 * Purpose: "Add Facility" button — opens the form and shows the result ("FAC-0003 added") as a toast.
 */
import { useEffect, useState } from "react";
import { CheckCircle2, Dumbbell, Plus } from "lucide-react";
import Modal from "@/components/ui/modal";
import type { FacilityFormOptions } from "../types";
import FacilityForm from "./facility-form";

export default function AddFacilityButton({ options }: { options: FacilityFormOptions }) {
    const [open, setOpen] = useState(false);
    const [message, setMessage] = useState<string | null>(null);

    // Hide the message after 4 seconds
    useEffect(() => {
        if (!message) return;
        const timer = setTimeout(() => setMessage(null), 4000);
        return () => clearTimeout(timer);
    }, [message]);

    return (
        <>
            <button type="button" onClick={() => setOpen(true)} className="inline-flex h-9 items-center gap-2 rounded-control bg-primary-600 px-4 font-medium text-white hover:bg-primary-700">
                <Plus className="size-4" />
                Add Facility
            </button>

            {/* Mounts only while open → always starts empty */}
            <Modal open={open} onClose={() => setOpen(false)} className="max-w-3xl" icon={Dumbbell} title="Add Facility" description="A shared place residents can book">
                {open && (
                    <FacilityForm
                        options={options}
                        onCancel={() => setOpen(false)}
                        onSaved={(text) => {
                            setOpen(false);
                            setMessage(text);
                        }}
                    />
                )}
            </Modal>

            {message && (
                <div role="status" className="fixed end-6 bottom-6 z-50 flex items-center gap-2 rounded-control border border-success-line bg-success-soft px-4 py-3 text-small font-medium text-success-ink shadow-pop">
                    <CheckCircle2 className="size-4" />
                    {message}
                </div>
            )}
        </>
    );
}
