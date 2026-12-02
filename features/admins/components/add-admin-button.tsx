"use client";
/**
 * File: features/admins/components/add-admin-button.tsx
 * Purpose: Page actions for Admins — "Bulk Import" (coming soon) and "Add Admin"
 * (opens the Add Admin modal and shows a success message).
 */
import { useEffect, useState } from "react";
import { CheckCircle2, Plus, Upload, UserCog } from "lucide-react";
import Modal from "@/components/ui/modal";
import type { Building } from "@/features/locations/types";
import type { Role } from "@/features/roles/types";
import AdminForm from "./admin-form";

type AddAdminButtonProps = {
    roles: Role[];
    buildings: Building[];
};

export default function AddAdminButton({ roles, buildings }: AddAdminButtonProps) {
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
            {/* Bulk import from the Excel template (Step E) */}
            <button type="button" disabled title="Coming soon" className="inline-flex h-9 items-center gap-2 rounded-control border border-border bg-surface px-4 font-medium text-ink-3">
                <Upload className="size-4" />
                Bulk Import
            </button>

            <button
                type="button"
                onClick={() => setOpen(true)}
                className="inline-flex h-9 items-center gap-2 rounded-control bg-primary-600 px-4 font-medium text-white hover:bg-primary-700"
            >
                <Plus className="size-4" />
                Add Admin
            </button>

            <Modal open={open} onClose={() => setOpen(false)} className="max-w-3xl" icon={UserCog} title="Add Admin" description="Create a new admin for your property management team">
                <AdminForm
                    roles={roles}
                    buildings={buildings}
                    onCancel={() => setOpen(false)}
                    onCreated={(values) => {
                        setOpen(false);
                        setMessage(values.sendActivation ? `${values.name} added — activation email sent (demo)` : `${values.name} added (demo)`);
                    }}
                />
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