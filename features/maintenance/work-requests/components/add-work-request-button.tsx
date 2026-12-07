"use client";
/**
 * File: features/maintenance/work-requests/components/add-work-request-button.tsx
 * Purpose: "New Request" button — opens the Send Work Request form and shows the result
 *          ("WR-000012 sent") as a toast.
 */
import { useEffect, useState } from "react";
import { CheckCircle2, ClipboardList, Plus } from "lucide-react";
import Modal from "@/components/ui/modal";
import type { WorkRequestFormOptions } from "../types";
import WorkRequestForm from "./work-request-form";

export default function AddWorkRequestButton({ options }: { options: WorkRequestFormOptions }) {
    const [open, setOpen] = useState(false);
    const [message, setMessage] = useState<string | null>(null);

    // Hide the message after 5 seconds
    useEffect(() => {
        if (!message) return;
        const timer = setTimeout(() => setMessage(null), 5000);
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
                New Request
            </button>

            {/* Mounts only while open → always starts empty */}
            <Modal open={open} onClose={() => setOpen(false)} className="max-w-3xl" icon={ClipboardList} title="New Work Request" description="Tell us what needs fixing — we'll review it and send a technician">
                {open && (
                    <WorkRequestForm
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
