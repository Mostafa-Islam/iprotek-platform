"use client";
/**
 * File: features/maintenance/dlp-periods/components/add-dlp-period-button.tsx
 * Purpose: "Add DLP Period" button — opens the form and shows the result ("DLP-0003 added") as a toast.
 */
import { useEffect, useState } from "react";
import { CheckCircle2, Plus, ShieldCheck } from "lucide-react";
import Modal from "@/components/ui/modal";
import type { DlpPeriodFormOptions } from "../types";
import DlpPeriodForm from "./dlp-period-form";

export default function AddDlpPeriodButton({ options }: { options: DlpPeriodFormOptions }) {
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
                Add DLP Period
            </button>

            {/* Mounts only while open → always starts empty */}
            <Modal open={open} onClose={() => setOpen(false)} className="max-w-3xl" icon={ShieldCheck} title="Add DLP Period" description="The contractor's Defect Liability Period after handover">
                {open && (
                    <DlpPeriodForm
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
