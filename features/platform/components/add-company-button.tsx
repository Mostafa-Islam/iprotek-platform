"use client";
/**
 * File: features/platform/components/add-company-button.tsx
 * Purpose: "Add Company" button — opens the Add Company modal; after saving shows the first admin's activation
 *          link (shared ActivationLinkModal) and then opens the new company's page.
 */
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Building, Plus } from "lucide-react";
import Modal from "@/components/ui/modal";
import ActivationLinkModal, { type ActivationLink } from "@/features/auth/components/activation-link-modal";
import CompanyForm from "./company-form";

export default function AddCompanyButton() {
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const [link, setLink] = useState<ActivationLink | null>(null);
    const [createdId, setCreatedId] = useState<string | null>(null);

    return (
        <>
            <button type="button" onClick={() => setOpen(true)} className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700">
                <Plus className="size-4" />
                Add Company
            </button>

            {/* The form mounts only while open → it always starts empty */}
            <Modal open={open} onClose={() => setOpen(false)} className="max-w-3xl" icon={Building} title="Add Company" description="New customer: profile, address, first admin and modules">
                {open && (
                    <CompanyForm
                        onCancel={() => setOpen(false)}
                        onSaved={(created) => {
                            setOpen(false);
                            if (!created) return;
                            setCreatedId(created.id);
                            setLink({ name: created.adminName, email: created.adminEmail, url: created.activationUrl });
                        }}
                    />
                )}
            </Modal>

            {/* First admin's link (shown once), then the new company's page */}
            <ActivationLinkModal
                link={link}
                title="Company created"
                onClose={() => {
                    setLink(null);
                    if (createdId) router.push(`/platform/companies/${createdId}`);
                }}
            />
        </>
    );
}
