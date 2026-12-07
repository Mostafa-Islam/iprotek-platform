"use client";
/**
 * File: features/maintenance/vendors/components/add-vendor-button.tsx
 * Purpose: "Add Vendor" button — opens the Add Vendor modal and shows a success message
 *          with the vendor code the API gave.
 */
import { useEffect, useState } from "react";
import { CheckCircle2, Plus, Truck } from "lucide-react";
import Modal from "@/components/ui/modal";
import type { VendorService } from "../types";
import VendorForm from "./vendor-form";

export default function AddVendorButton({ services }: { services: VendorService[] }) {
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
                Add Vendor
            </button>

            {/* The form mounts only while open → it always starts empty */}
            <Modal open={open} onClose={() => setOpen(false)} className="max-w-3xl" icon={Truck} title="Add Vendor" description="External contractors and parts suppliers">
                {open && (
                    <VendorForm
                        services={services}
                        onCancel={() => setOpen(false)}
                        onSaved={(values, vendorCode) => {
                            setOpen(false);
                            setMessage(`${values.name} added as ${vendorCode ?? "vendor"}`);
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
