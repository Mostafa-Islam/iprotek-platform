"use client";
/**
 * File: features/leasing/components/add-enquiry-button.tsx
 * Purpose: "New Enquiry" button of the pipeline — opens the form (also from the URL "?new=1", e.g. a dashboard quick
 *          action) and shows "ENQ-000012 added" after saving.
 */
import { Plus, UserRoundSearch } from "lucide-react";
import Modal from "@/components/ui/modal";
import { useOpenFromUrl } from "@/lib/use-open-from-url";
import type { LeasingFormOptions } from "../types";
import EnquiryForm from "./enquiry-form";
import { useSavedToast } from "./saved-toast";

export default function AddEnquiryButton({ options, defaultOpen = false }: { options: LeasingFormOptions; defaultOpen?: boolean }) {
    const { open, show, close } = useOpenFromUrl(defaultOpen);
    const saved = useSavedToast();

    return (
        <>
            <button type="button" onClick={show} className="inline-flex h-9 items-center gap-2 rounded-control bg-primary-600 px-4 font-medium text-white hover:bg-primary-700">
                <Plus className="size-4" />
                New Enquiry
            </button>

            {/* Mounts only while open → always starts empty */}
            <Modal open={open} onClose={close} className="max-w-3xl" icon={UserRoundSearch} title="New Enquiry" description="A prospect looking for a unit">
                {open && (
                    <EnquiryForm
                        options={options}
                        onCancel={close}
                        onSaved={(text) => {
                            close();
                            saved.show(text);
                        }}
                    />
                )}
            </Modal>
            {saved.toast}
        </>
    );
}
