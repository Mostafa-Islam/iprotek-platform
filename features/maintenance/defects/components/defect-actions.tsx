"use client";
/**
 * File: features/maintenance/defects/components/defect-actions.tsx
 * Purpose: Header buttons of the defect page, by status and permission (the same flow table as the API — status.ts):
 *          - Reported / Eligible / Not eligible: Assess (defects.approve), Send to Contractor (Eligible, defects.edit),
 *            Convert to Work Order (Not eligible, defects.approve + work-orders.create); ⋯ Edit, Cancel, Delete
 *          - Sent / Inspected / Reopened: Record Inspection, Mark Rectified (defects.edit); ⋯ Back-charge (convert)
 *          - Rectified: Verify & Close, Reopen (defects.approve)
 *          - always: Print notice (the browser's print → "Save as PDF" for the contractor)
 *          Each opens its dialog (defect-step-dialogs.tsx); results show as a toast. The API is the real lock.
 */
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowRightCircle, Ban, Bug, CheckCircle2, ClipboardCheck, Gavel, Pencil, RotateCcw, Scale, Send, Trash2, Users, Wrench, type LucideIcon } from "lucide-react";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Modal from "@/components/ui/modal";
import PrintButton from "@/components/ui/print-button";
import RowMenu from "@/components/ui/row-menu";
import { cn } from "@/lib/utils";
import type { WorkOrderFormOptions } from "../../work-orders/types";
import { deleteDefect } from "../actions";
import { ASSESSMENT_STATUSES, canMoveDefect, CONTRACTOR_STATUSES, isBackCharge } from "../status";
import type { DefectDetail, DefectFormOptions, DefectPermissions } from "../types";
import DefectForm from "./defect-form";
import { AssessForm, CancelForm, ConvertForm, InspectionForm, NoteForm, ReopenForm, SendForm } from "./defect-step-dialogs";

type Step = "edit" | "assess" | "send" | "inspection" | "rectify" | "close" | "reopen" | "cancel" | "convert" | "delete";

type DefectActionsProps = {
    defect: DefectDetail;
    can: DefectPermissions;
    today: string; // company time zone
    defaultTarget: string; // today + the severity's days (setting "defects")
    defectOptions?: DefectFormOptions; // Edit form lists
    workOrderOptions?: WorkOrderFormOptions; // Convert form lists
};

// Dialog title + icon + width
const DIALOG: Record<Exclude<Step, "delete">, { title: string; icon: LucideIcon; wide?: boolean }> = {
    edit: { title: "Edit Defect", icon: Bug, wide: true },
    assess: { title: "Assess against the DLP", icon: Scale },
    send: { title: "Send to Contractor", icon: Send },
    inspection: { title: "Joint Inspection", icon: Users, wide: true },
    rectify: { title: "Mark Rectified", icon: Wrench },
    close: { title: "Verify & Close", icon: ClipboardCheck },
    reopen: { title: "Reopen Defect", icon: RotateCcw },
    cancel: { title: "Cancel Defect", icon: Ban },
    convert: { title: "Convert to Work Order", icon: ArrowRightCircle, wide: true },
};

export default function DefectActions({ defect, can, today, defaultTarget, defectOptions, workOrderOptions }: DefectActionsProps) {
    const router = useRouter();
    const [step, setStep] = useState<Step | null>(null);
    const [message, setMessage] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();
    const s = defect.status;

    // Hide the message after 5 seconds
    useEffect(() => {
        if (!message) return;
        const timer = setTimeout(() => setMessage(null), 5000);
        return () => clearTimeout(timer);
    }, [message]);

    // What this user may do now (flow table + permissions)
    const may = {
        assess: can.approve && ASSESSMENT_STATUSES.includes(s) && !!defect.eligibilityCheck,
        send: can.edit && canMoveDefect(s, "SENT"),
        convert: can.convert && !!workOrderOptions && canMoveDefect(s, "CONVERTED"),
        inspect: can.edit && CONTRACTOR_STATUSES.includes(s),
        rectify: can.edit && canMoveDefect(s, "RECTIFIED"),
        close: can.approve && canMoveDefect(s, "CLOSED"),
        reopen: can.approve && canMoveDefect(s, "REOPENED"),
        edit: can.edit && ASSESSMENT_STATUSES.includes(s) && !!defectOptions,
        cancel: can.approve && canMoveDefect(s, "CANCELLED"),
        delete: can.delete && (s === "REPORTED" || s === "CANCELLED") && !defect.request,
    };
    const backCharge = may.convert && isBackCharge(s);

    const done = (text: string) => {
        setStep(null);
        setMessage(text);
    };

    const remove = () =>
        startTransition(async () => {
            const result = await deleteDefect(defect.id);
            if (!result.ok) return setError(result.error);
            router.push("/defects");
        });

    const primary = "inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-4 font-medium text-white hover:bg-primary-700";
    const secondary = "inline-flex h-10 items-center gap-2 rounded-control border border-border bg-surface px-4 font-medium text-ink-2 hover:bg-bg";
    const open = (next: Step) => {
        setError(null);
        setStep(next);
    };

    return (
        <div className="flex flex-wrap items-center gap-2 print:hidden">
            {/* ---------- Main buttons of this status ---------- */}
            {may.assess && (
                <button type="button" onClick={() => open("assess")} className={s === "REPORTED" ? primary : secondary}>
                    <Gavel className="size-4" />
                    {s === "REPORTED" ? "Assess" : "Change Decision"}
                </button>
            )}
            {may.send && (
                <button type="button" onClick={() => open("send")} className={primary}>
                    <Send className="size-4 rtl:rotate-180" />
                    Send to Contractor
                </button>
            )}
            {may.convert && !backCharge && (
                <button type="button" onClick={() => open("convert")} className={primary}>
                    <ArrowRightCircle className="size-4 rtl:rotate-180" />
                    Convert to Work Order
                </button>
            )}
            {may.inspect && (
                <button type="button" onClick={() => open("inspection")} className={secondary}>
                    <Users className="size-4" />
                    Record Inspection
                </button>
            )}
            {may.rectify && (
                <button type="button" onClick={() => open("rectify")} className={primary}>
                    <Wrench className="size-4" />
                    Mark Rectified
                </button>
            )}
            {may.close && (
                <button type="button" onClick={() => open("close")} className={primary}>
                    <ClipboardCheck className="size-4" />
                    Verify & Close
                </button>
            )}
            {may.reopen && (
                <button type="button" onClick={() => open("reopen")} className="inline-flex h-10 items-center gap-2 rounded-control border border-danger-line bg-surface px-4 font-medium text-danger-ink hover:bg-danger-soft">
                    <RotateCcw className="size-4" />
                    Reopen
                </button>
            )}

            <PrintButton label="Print notice" />

            {/* ---------- Less common actions ---------- */}
            <RowMenu
                items={[
                    { label: "Edit", icon: Pencil, onSelect: () => open("edit"), hidden: !may.edit },
                    { label: "Back-charge (work order)", icon: ArrowRightCircle, onSelect: () => open("convert"), hidden: !backCharge },
                    { label: "Cancel defect", icon: Ban, onSelect: () => open("cancel"), hidden: !may.cancel },
                    { label: "Delete", icon: Trash2, onSelect: () => open("delete"), danger: true, hidden: !may.delete },
                ]}
            />

            {/* ---------- The open step's dialog (mounts only while open) ---------- */}
            {step && step !== "delete" && (
                <Modal open onClose={() => setStep(null)} className={cn(DIALOG[step].wide ? "max-w-4xl" : "max-w-xl")} icon={DIALOG[step].icon} title={DIALOG[step].title} description={`${defect.defectNumber} • ${defect.title}`}>
                    {step === "edit" && defectOptions && <DefectForm options={defectOptions} today={today} defect={defect} onCancel={() => setStep(null)} onSaved={done} />}
                    {step === "assess" && <AssessForm defect={defect} onCancel={() => setStep(null)} onDone={done} />}
                    {step === "send" && <SendForm defect={defect} today={today} defaultTarget={defaultTarget} onCancel={() => setStep(null)} onDone={done} />}
                    {step === "inspection" && <InspectionForm defect={defect} today={today} canApprove={can.approve} onCancel={() => setStep(null)} onDone={done} />}
                    {(step === "rectify" || step === "close") && <NoteForm defect={defect} kind={step} onCancel={() => setStep(null)} onDone={done} />}
                    {step === "reopen" && <ReopenForm defect={defect} today={today} defaultTarget={defaultTarget} onCancel={() => setStep(null)} onDone={done} />}
                    {step === "cancel" && <CancelForm defect={defect} onCancel={() => setStep(null)} onDone={done} />}
                    {step === "convert" && workOrderOptions && <ConvertForm defect={defect} options={workOrderOptions} onCancel={() => setStep(null)} onDone={done} />}
                </Modal>
            )}

            <ConfirmDialog
                open={step === "delete"}
                title="Delete defect"
                message={
                    <>
                        Delete <span className="font-semibold text-ink">{defect.defectNumber}</span>? Its photos and timeline go with it. The audit log keeps a note.
                    </>
                }
                confirmLabel="Delete"
                pending={pending}
                error={error}
                onConfirm={remove}
                onClose={() => setStep(null)}
            />

            {message && (
                <p role="status" className="fixed end-6 bottom-6 z-50 flex items-center gap-2 rounded-control border border-success-line bg-success-soft px-4 py-3 text-small font-medium text-success-ink shadow-pop">
                    <CheckCircle2 className="size-4" />
                    {message}
                </p>
            )}
        </div>
    );
}
