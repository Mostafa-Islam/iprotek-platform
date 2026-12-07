"use client";
/**
 * File: features/maintenance/parts/components/add-part-button.tsx
 * Purpose: "Add Part" button — opens the Add Part modal (optionally with an asset already ticked, from the
 *          asset page) and shows a success message with the part code the API gave.
 */
import { useEffect, useState } from "react";
import { CheckCircle2, Package, Plus } from "lucide-react";
import Modal from "@/components/ui/modal";
import type { PartFormOptions } from "../types";
import PartForm from "./part-form";

export default function AddPartButton({ options, presetAssetId }: { options: PartFormOptions; presetAssetId?: string }) {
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
            <button type="button" onClick={() => setOpen(true)} className="inline-flex h-9 items-center gap-2 rounded-control bg-primary-600 px-4 font-medium text-white hover:bg-primary-700">
                <Plus className="size-4" />
                Add Part
            </button>

            {/* The form mounts only while open → it always starts empty */}
            <Modal open={open} onClose={() => setOpen(false)} className="max-w-4xl" icon={Package} title="Add Part" description="Stock starts at 0 — use Receive to add stock">
                {open && (
                    <PartForm
                        options={options}
                        presetAssetId={presetAssetId}
                        onCancel={() => setOpen(false)}
                        onSaved={(values, partCode) => {
                            setOpen(false);
                            setMessage(`${values.name} added as ${partCode ?? "part"}`);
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
