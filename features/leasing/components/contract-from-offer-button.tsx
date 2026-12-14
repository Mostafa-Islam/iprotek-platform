"use client";
/**
 * File: features/leasing/components/contract-from-offer-button.tsx
 * Purpose: "Create contract" on an ACCEPTED offer (leasing.create): the lease form with the offer's terms; the API makes
 *          the offer CONTRACTED and the enquiry WON in the same transaction. Goes to the new contract's page.
 */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { FileCheck2 } from "lucide-react";
import Modal from "@/components/ui/modal";
import type { LeasingFormOptions, Offer } from "../types";
import LeaseContractForm from "./lease-contract-form";

export default function ContractFromOfferButton({ offer, options }: { offer: Offer; options: LeasingFormOptions }) {
    const router = useRouter();
    const [open, setOpen] = useState(false);
    return (
        <>
            <button type="button" onClick={() => setOpen(true)} className="inline-flex h-9 items-center gap-2 rounded-control bg-primary-600 px-4 text-small font-medium text-white hover:bg-primary-700">
                <FileCheck2 className="size-4" />
                Create contract
            </button>
            <Modal open={open} onClose={() => setOpen(false)} className="max-w-3xl" icon={FileCheck2} title="Create lease contract" description={`From ${offer.code} · ${offer.enquiry.prospectName}`}>
                {open && (
                    <LeaseContractForm
                        options={options}
                        offer={offer}
                        onCancel={() => setOpen(false)}
                        onSaved={({ id }) => {
                            setOpen(false);
                            router.push(`/contracts/${id}`);
                        }}
                    />
                )}
            </Modal>
        </>
    );
}
