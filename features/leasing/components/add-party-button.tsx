"use client";
/**
 * File: features/leasing/components/add-party-button.tsx
 * Purpose: "Add Party" (leasing.create) on the Owners & Tenants page — a person or a company; "PTY-0004 added" after saving.
 */
import { useState } from "react";
import { Plus, UsersRound } from "lucide-react";
import Modal from "@/components/ui/modal";
import PartyForm from "./party-form";
import { useSavedToast } from "./saved-toast";

export default function AddPartyButton() {
    const [open, setOpen] = useState(false);
    const saved = useSavedToast();
    return (
        <>
            <button type="button" onClick={() => setOpen(true)} className="inline-flex h-9 items-center gap-2 rounded-control bg-primary-600 px-4 font-medium text-white hover:bg-primary-700">
                <Plus className="size-4" />
                Add Party
            </button>
            <Modal open={open} onClose={() => setOpen(false)} className="max-w-3xl" icon={UsersRound} title="Add Party" description="An owner, landlord or tenant (person or company)">
                {open && (
                    <PartyForm
                        onCancel={() => setOpen(false)}
                        onSaved={(text) => {
                            setOpen(false);
                            saved.show(text);
                        }}
                    />
                )}
            </Modal>
            {saved.toast}
        </>
    );
}
