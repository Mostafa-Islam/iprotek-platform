"use client";
/**
 * File: features/maintenance/work-requests/components/add-work-request-button.tsx
 * Purpose: "New Request" button — opens the Send Work Request form and shows the result
 *          ("WR-000012 sent") as a toast.
 *          "defaultOpen" (from "?new=1") opens the form at once; closing it removes "new" from the URL.
 *          "preset" + "label": the asset page's "Report an issue" (place + text pre-filled, Step 30).
 */
import { useEffect, useState } from "react";
import { CheckCircle2, ClipboardList, Plus } from "lucide-react";
import Modal from "@/components/ui/modal";
import { useOpenFromUrl } from "@/lib/use-open-from-url";
import type { WorkRequestPreset } from "../payload";
import type { WorkRequestFormOptions } from "../types";
import { Tx } from "@/i18n/tx";
import WorkRequestForm from "./work-request-form";

type AddWorkRequestButtonProps = { options: WorkRequestFormOptions; defaultOpen?: boolean; preset?: WorkRequestPreset; label?: string };

export default function AddWorkRequestButton({ options, defaultOpen = false, preset, label = "New Request" }: AddWorkRequestButtonProps) {
    // defaultOpen = "?new=1" (dashboard quick action); closing removes it from the URL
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
            <button
                type="button"
                onClick={show}
                className="inline-flex h-9 items-center gap-2 rounded-control bg-primary-600 px-4 font-medium text-white hover:bg-primary-700"
            >
                <Plus className="size-4" />
                <Tx>{label}</Tx>
            </button>

            {/* Mounts only while open → always starts empty */}
            <Modal open={open} onClose={close} className="max-w-3xl" icon={ClipboardList} title="New Work Request" description="Tell us what needs fixing — we'll review it and send a technician">
                {open && (
                    <WorkRequestForm
                        options={options}
                        preset={preset}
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
                    <Tx>{message}</Tx>
                </div>
            )}
        </>
    );
}
