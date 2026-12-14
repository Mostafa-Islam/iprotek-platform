"use client";
/**
 * File: features/leasing/components/new-contract-button.tsx
 * Purpose: "New Contract" on the Contracts page (leasing.create) — also opens from the URL "?new=1" (dashboard quick
 *          actions): first the kind (tenant lease typed in / owner management agreement), then its form; goes to the new
 *          contract's page after saving. Leases from an accepted offer are made on the offer page.
 */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { FilePlus2, Handshake, KeyRound, Plus } from "lucide-react";
import Modal from "@/components/ui/modal";
import { useOpenFromUrl } from "@/lib/use-open-from-url";
import type { LeasingFormOptions } from "../types";
import LeaseContractForm from "./lease-contract-form";
import ManagementContractForm from "./management-contract-form";

export default function NewContractButton({ options, defaultOpen = false }: { options: LeasingFormOptions; defaultOpen?: boolean }) {
    const router = useRouter();
    const { open, show, close } = useOpenFromUrl(defaultOpen);
    const [kind, setKind] = useState<"lease" | "management" | null>(null);

    const done = () => {
        close();
        setKind(null);
    };
    const saved = ({ id }: { id: string }) => {
        done();
        router.push(`/contracts/${id}`);
    };

    return (
        <>
            <button type="button" onClick={show} className="inline-flex h-9 items-center gap-2 rounded-control bg-primary-600 px-4 font-medium text-white hover:bg-primary-700">
                <Plus className="size-4" />
                New Contract
            </button>

            <Modal
                open={open}
                onClose={done}
                className={kind ? "max-w-3xl" : "max-w-lg"}
                icon={FilePlus2}
                title={kind === "lease" ? "New tenant lease" : kind === "management" ? "New management agreement" : "New contract"}
                description={kind ? "Saved as a draft — sign and activate it on its page" : undefined}
            >
                {open && !kind && (
                    // Step 1: which kind
                    <div className="space-y-3 p-6">
                        {[
                            { id: "lease" as const, icon: KeyRound, title: "Tenant lease", text: "Landlord ↔ tenant for one unit — typed in, or an existing tenant's running lease" },
                            { id: "management" as const, icon: Handshake, title: "Management agreement", text: "Owner ↔ your company: the whole building or some levels / units" },
                        ].map((k) => (
                            <button key={k.id} type="button" onClick={() => setKind(k.id)} className="flex w-full items-start gap-3 rounded-control border border-border bg-surface p-4 text-start hover:border-primary-500 hover:bg-primary-50">
                                <k.icon className="mt-0.5 size-5 text-primary-600" />
                                <span>
                                    <span className="block font-medium text-ink">{k.title}</span>
                                    <span className="block text-small text-ink-3">{k.text}</span>
                                </span>
                            </button>
                        ))}
                        <p className="text-caption text-ink-3">A lease from an accepted offer: open the offer and press “Create contract”.</p>
                    </div>
                )}
                {open && kind === "lease" && <LeaseContractForm options={options} onCancel={done} onSaved={saved} />}
                {open && kind === "management" && <ManagementContractForm options={options} onCancel={done} onSaved={saved} />}
            </Modal>
        </>
    );
}
