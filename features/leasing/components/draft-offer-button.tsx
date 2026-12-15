"use client";
/**
 * File: features/leasing/components/draft-offer-button.tsx
 * Purpose: "Draft offer" on the enquiry page (open enquiries, leasing.create) — opens the offer form for the enquiry's
 *          building and goes to the new offer's page after saving (submit it for approval there).
 */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { FileSignature, Plus } from "lucide-react";
import Modal from "@/components/ui/modal";
import type { EnquiryDetail, LeasingFormOptions } from "../types";
import OfferForm from "./offer-form";

export default function DraftOfferButton({ enquiry, options }: { enquiry: EnquiryDetail; options: LeasingFormOptions }) {
    const router = useRouter();
    const [open, setOpen] = useState(false);

    return (
        <>
            <button type="button" onClick={() => setOpen(true)} className="inline-flex h-9 items-center gap-2 rounded-control bg-primary-600 px-4 text-small font-medium text-white hover:bg-primary-700">
                <Plus className="size-4" />
                Draft offer
            </button>
            <Modal open={open} onClose={() => setOpen(false)} className="max-w-3xl" icon={FileSignature} title="Draft offer" description={`${enquiry.code} · ${enquiry.prospectName}`}>
                {open && (
                    <OfferForm
                        enquiryId={enquiry.id}
                        buildingId={enquiry.buildingId}
                        preferredUnitId={enquiry.units[0]?.id}
                        wantedFrom={enquiry.wantedFrom}
                        agentPartyId={enquiry.agentPartyId}
                        options={options}
                        onCancel={() => setOpen(false)}
                        onSaved={({ id }) => {
                            setOpen(false);
                            router.push(`/leasing/offers/${id}`);
                        }}
                    />
                )}
            </Modal>
        </>
    );
}
