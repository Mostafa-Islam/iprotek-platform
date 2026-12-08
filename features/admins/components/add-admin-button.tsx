"use client";
/**
 * File: features/admins/components/add-admin-button.tsx
 * Purpose: Page actions for Admins — "Bulk Import" (coming soon) and "Add Admin".
 *          After creating an admin, shows the activation link to copy and send to them.
 */
import { useState } from "react";
import { Plus, Upload, UserCog } from "lucide-react";
import Modal from "@/components/ui/modal";
import type { Building } from "@/features/locations/types";
import type { Role } from "@/features/roles/types";
import ActivationLinkModal, { type ActivationLink } from "@/features/auth/components/activation-link-modal";
import AdminForm from "./admin-form";

type AddAdminButtonProps = {
    roles: Role[];
    buildings: Building[];
};

export default function AddAdminButton({ roles, buildings }: AddAdminButtonProps) {
    const [open, setOpen] = useState(false);
    const [link, setLink] = useState<ActivationLink | null>(null);

    return (
        <>
            {/* Admin import comes later: new admins need their activation links sent by email (other data: Settings → Import) */}
            <button type="button" disabled title="Coming soon — needs email sending for activation links" className="inline-flex h-9 items-center gap-2 rounded-control border border-border bg-surface px-4 font-medium text-ink-3">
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

            {/* Step 1: the Add Admin form */}
            <Modal open={open} onClose={() => setOpen(false)} className="max-w-3xl" icon={UserCog} title="Add Admin" description="Create a new admin for your property management team">
                <AdminForm
                    roles={roles}
                    buildings={buildings}
                    onCancel={() => setOpen(false)}
                    onSaved={(values, url) => {
                        setOpen(false);
                        if (url) setLink({ name: values.name, email: values.email, url });
                    }}
                />
            </Modal>

            {/* Step 2: the activation link (shown once) */}
            <ActivationLinkModal link={link} onClose={() => setLink(null)} />
        </>
    );
}