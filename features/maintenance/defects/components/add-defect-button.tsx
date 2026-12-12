"use client";
/**
 * File: features/maintenance/defects/components/add-defect-button.tsx
 * Purpose: "Report Defect" button — opens the Report Defect form and shows the result ("DEF-000012 reported") as a toast.
 *          "defaultOpen" (from "?new=1") opens the form at once; closing it removes "new" from the URL.
 */
import { useEffect, useState } from "react";
import { Bug, CheckCircle2, Plus } from "lucide-react";
import Modal from "@/components/ui/modal";
import { useOpenFromUrl } from "@/lib/use-open-from-url";
import type { DefectFormOptions } from "../types";
import DefectForm from "./defect-form";

export default function AddDefectButton({ options, today, defaultOpen = false }: { options: DefectFormOptions; today: string; defaultOpen?: boolean }) {
    const { open, show, close } = useOpenFromUrl(defaultOpen);
    const [message, setMessage] = useState<string | null>(null);

    // Hide the message after 5 seconds
    useEffect(() => {
        if (!message) return;
        const timer = setTimeout(() => setMessage(null), 5000);
        return () => clearTimeout(timer);
    }, [message]);

    return (
        <>
            <button type="button" onClick={show} className="inline-flex h-9 items-center gap-2 rounded-control bg-primary-600 px-4 font-medium text-white hover:bg-primary-700">
                <Plus className="size-4" />
                Report Defect
            </button>

            {/* Mounts only while open → always starts empty */}
            <Modal open={open} onClose={close} className="max-w-3xl" icon={Bug} title="Report Defect" description="A defect found after handover — we check it against the contractor's DLP">
                {open && (
                    <DefectForm
                        options={options}
                        today={today}
                        onCancel={close}
                        onSaved={(text) => {
                            close();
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
