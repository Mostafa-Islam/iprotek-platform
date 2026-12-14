"use client";
/**
 * File: features/leasing/components/contract-actions.tsx
 * Purpose: Buttons of the contract page by the flow + permissions (status.ts contractActions — the API is the lock):
 *          Edit · Sign (leasing.edit) · Activate · Give notice · Terminate · Close as expired · Cancel (leasing.approve —
 *          hidden without it) · Renew (leasing.create) · Delete (leasing.delete, drafts / cancelled not from an offer).
 *          "Close as expired" shows only when the API says the end date has passed.
 */
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Ban, CalendarX2, LogOut, Pencil, PenLine, PlayCircle, RefreshCw, Send, Trash2, type LucideIcon } from "lucide-react";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Modal from "@/components/ui/modal";
import { cn } from "@/lib/utils";
import { cancelContract, deleteContract } from "../actions";
import { REASON_MIN } from "../schema";
import { contractActions } from "../status";
import type { ContractDetail } from "../types";
import ContractEditForm from "./contract-edit-form";
import { ActivateDialog, EndDialog, NoticeDialog, RenewDialog, SignDialog } from "./contract-step-dialogs";
import TextStepDialog from "./text-step-dialog";

type Step = "edit" | "sign" | "activate" | "notice" | "renew" | "terminate" | "expire" | "cancel" | "delete";
type Can = { edit: boolean; approve: boolean; create: boolean; delete: boolean };

const TITLE: Record<Step, string> = {
    edit: "Edit contract",
    sign: "Mark signed",
    activate: "Activate",
    notice: "Give notice",
    renew: "Renew",
    terminate: "Terminate",
    expire: "Close as expired",
    cancel: "Cancel contract",
    delete: "Delete contract",
};

export default function ContractActions({ contract, today, can }: { contract: ContractDetail; today: string; can: Can }) {
    const router = useRouter();
    const [step, setStep] = useState<Step | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();
    const show = contractActions(
        { status: contract.status, expiryState: contract.expiry.state, noticeGiven: !!contract.plannedEndDate, renewalStatus: contract.renewal?.status, fromOffer: !!contract.offer },
        can,
    );

    const buttons: { id: Step; icon: LucideIcon; show: boolean; main?: boolean; danger?: boolean }[] = [
        { id: "edit", icon: Pencil, show: show.edit },
        { id: "sign", icon: PenLine, show: show.sign, main: true },
        { id: "activate", icon: PlayCircle, show: show.activate, main: true },
        { id: "renew", icon: RefreshCw, show: show.renew },
        { id: "notice", icon: Send, show: show.notice },
        { id: "expire", icon: CalendarX2, show: show.expire, main: true },
        { id: "terminate", icon: LogOut, show: show.terminate, danger: true },
        { id: "cancel", icon: Ban, show: show.cancel, danger: true },
        { id: "delete", icon: Trash2, show: show.delete, danger: true },
    ];

    const remove = () =>
        startTransition(async () => {
            const result = await deleteContract(contract.id);
            if (!result.ok) return setError(result.error);
            router.push("/contracts");
        });

    const close = () => {
        setStep(null);
        setError(null);
    };
    const summary = `${contract.code} · ${contract.wholeBuilding ? contract.buildingName : contract.units.map((u) => u.number).join(", ")}`;

    return (
        <>
            <div className="flex flex-wrap justify-end gap-2">
                {buttons
                    .filter((b) => b.show)
                    .map((b) => (
                        <button
                            key={b.id}
                            type="button"
                            onClick={() => setStep(b.id)}
                            className={cn(
                                "inline-flex h-9 items-center gap-2 rounded-control px-4 text-small font-medium",
                                b.main ? "bg-primary-600 text-white hover:bg-primary-700" : "border border-border bg-surface text-ink-2 hover:bg-bg",
                                b.danger && "text-danger-ink"
                            )}
                        >
                            <b.icon className="size-4" />
                            {TITLE[b.id]}
                        </button>
                    ))}
            </div>

            {/* ---------- Dialogs ---------- */}
            {step && step !== "delete" && (
                <Modal open onClose={close} className={step === "edit" ? "max-w-2xl" : "max-w-lg"} title={TITLE[step]} description={summary}>
                    {step === "edit" && <ContractEditForm contract={contract} onClose={close} />}
                    {step === "sign" && <SignDialog contract={contract} today={today} onClose={close} />}
                    {step === "activate" && <ActivateDialog contract={contract} today={today} onClose={close} />}
                    {step === "notice" && <NoticeDialog contract={contract} today={today} onClose={close} />}
                    {step === "renew" && <RenewDialog contract={contract} onClose={close} />}
                    {(step === "terminate" || step === "expire") && <EndDialog contract={contract} today={today} mode={step} onClose={close} />}
                    {step === "cancel" && (
                        <TextStepDialog
                            summary={contract.offer ? `Made from offer ${contract.offer.code} — the offer stays as history.` : "The contract closes; nothing else changes."}
                            field="Reason"
                            min={REASON_MIN}
                            confirmLabel="Cancel contract"
                            danger
                            run={(reason) => cancelContract(contract.id, reason)}
                            onClose={close}
                        />
                    )}
                </Modal>
            )}
            <ConfirmDialog
                open={step === "delete"}
                title="Delete contract?"
                message={`${contract.code} and its documents will be deleted.`}
                confirmLabel="Delete"
                pending={pending}
                error={error}
                onConfirm={remove}
                onClose={close}
            />
        </>
    );
}
