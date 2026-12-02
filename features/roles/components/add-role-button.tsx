"use client";
/**
 * File: features/roles/components/add-role-button.tsx
 * Purpose: "Add Role" button — opens the Add Role modal and shows a success message.
 */
import { useEffect, useState } from "react";
import { CheckCircle2, Plus, ShieldCheck } from "lucide-react";
import Modal from "@/components/ui/modal";
import type { ModuleKey } from "@/config/modules";
import RoleForm from "./role-form";

export default function AddRoleButton({ enabledModules }: { enabledModules: ModuleKey[] }) {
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
                Add Role
            </button>

            <Modal open={open} onClose={() => setOpen(false)} className="max-w-6xl" icon={ShieldCheck} title="Add Role" description="Create a role with its data scope and module permissions">
                <RoleForm
                    enabledModules={enabledModules}
                    onCancel={() => setOpen(false)}
                    onCreated={(values) => {
                        setOpen(false);
                        setMessage(`Role "${values.name}" created with ${values.permissions.length} permissions (demo)`);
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