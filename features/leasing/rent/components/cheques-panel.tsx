"use client";
/**
 * File: features/leasing/rent/components/cheques-panel.tsx
 * Purpose: "Cheques" tab of a lease (Step 39, rent.view): its post-dated cheques (cheques-table.tsx, compact) and "Receive
 *          cheques" (rent.create) — also on a signed lease, before the schedule exists.
 */
import { useState } from "react";
import { Landmark, Plus } from "lucide-react";
import Modal from "@/components/ui/modal";
import type { LeaseMoney, RentCan } from "../types";
import ChequesTable from "./cheques-table";
import ReceiveChequesForm from "./receive-cheques-form";
import { SMALL_MAIN_BUTTON } from "./step-dialog";

export default function ChequesPanel({ money, can }: { money: LeaseMoney; can: RentCan }) {
    const [receiving, setReceiving] = useState(false);
    return (
        <div className="space-y-4">
            {can.create && money.canReceiveCheques && (
                <button type="button" onClick={() => setReceiving(true)} className={SMALL_MAIN_BUTTON}>
                    <Plus className="size-4" />
                    Receive cheques
                </button>
            )}
            {money.contractStatus === "SIGNED" && money.cheques.length > 0 && <p className="text-small text-ink-2">The lease isn&apos;t active yet: these cheques are linked to the schedule on activation and can be deposited after that.</p>}
            <ChequesTable data={money.cheques} today={money.today} bankCharge={money.settings.bouncedChequeFee} canEdit={can.edit} compact />

            <Modal open={receiving} onClose={() => setReceiving(false)} icon={Landmark} title="Receive cheques" description={`${money.contractCode} · ${money.tenantName}`}>
                <ReceiveChequesForm lease={money} onClose={() => setReceiving(false)} />
            </Modal>
        </div>
    );
}
