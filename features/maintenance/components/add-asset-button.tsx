"use client";
/**
 * File: features/maintenance/components/add-asset-button.tsx
 * Purpose: "Add Asset" button — opens the Add Asset modal and shows a success message
 *          with the asset code the API gave. "preset" pre-fills the place.
 */
import { useEffect, useState } from "react";
import { Boxes, CheckCircle2, Plus } from "lucide-react";
import Modal from "@/components/ui/modal";
import type { PresetPlace } from "../payload";
import AssetForm, { type AssetFormLists } from "./asset-form";

type AddAssetButtonProps = AssetFormLists & { preset?: PresetPlace };

export default function AddAssetButton({ preset, ...lists }: AddAssetButtonProps) {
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
                Add Asset
            </button>

            {/* The form mounts only while open → it always starts empty */}
            <Modal open={open} onClose={() => setOpen(false)} className="max-w-4xl" icon={Boxes} title="Add Asset" description="Register equipment to maintain (AC, pumps, elevators, generators…)">
                {open && (
                    <AssetForm
                        {...lists}
                        preset={preset}
                        onCancel={() => setOpen(false)}
                        onSaved={(values, assetCode) => {
                            setOpen(false);
                            setMessage(`${values.name} added as ${assetCode ?? "a new asset"}`);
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
