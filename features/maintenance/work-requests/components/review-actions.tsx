"use client";
/**
 * File: features/maintenance/work-requests/components/review-actions.tsx
 * Purpose: Reviewer buttons on an open request (Submitted / Approved):
 *          - Approve (Submitted only)
 *          - Reject → reason dialog (required)
 *          - Convert to Work Order → the Add Work Order form, pre-filled with the request (requester,
 *            building / level / unit, category, priority, description); saving creates AND links it.
 *          - Convert to Defect (Step 36) → when the place is under a contractor's DLP (the API's rule, "request.dlp"): the
 *            request becomes a DLP defect instead (needs defects.create too)
 *          Shown by permission (approve; convert also needs work-orders.create); the API checks again.
 */
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRightCircle, CheckCircle2, Loader2, ShieldCheck, ThumbsUp, XCircle } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import Modal from "@/components/ui/modal";
import { cn } from "@/lib/utils";
import ConvertRequestForm from "../../defects/components/convert-request-form";
import type { DefectFormOptions } from "../../defects/types";
import WorkOrderForm from "../../work-orders/components/work-order-form";
import type { WorkOrderFormOptions } from "../../work-orders/types";
import { approveWorkRequest, rejectWorkRequest } from "../actions";
import { workOrderValuesFromRequest } from "../payload";
import { rejectFormSchema, type RejectFormValues } from "../schema";
import { canMoveRequest } from "../status";
import type { WorkRequest, WorkRequestPermissions } from "../types";

type ReviewActionsProps = {
    request: WorkRequest;
    can: WorkRequestPermissions;
    workOrderOptions?: WorkOrderFormOptions;
    defectCategories?: DefectFormOptions["categories"]; // given → "Convert to Defect" may show (Step 36)
};

export default function ReviewActions({ request, can, workOrderOptions, defectCategories }: ReviewActionsProps) {
    const [dialog, setDialog] = useState<"reject" | "convert" | "defect" | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [message, setMessage] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    const approve = () =>
        startTransition(async () => {
            setError(null);
            const result = await approveWorkRequest(request.id);
            if (!result.ok) setError(result.error);
        });

    const canApprove = can.approve && canMoveRequest(request.status, "APPROVED");
    const canReject = can.approve && canMoveRequest(request.status, "REJECTED");
    const canConvert = can.convert && !!workOrderOptions && canMoveRequest(request.status, "CONVERTED");
    // Under a contractor's DLP (the API's rule) → it can become a defect instead
    const canDefect = !!can.toDefect && !!defectCategories && !!request.dlp?.eligible && canMoveRequest(request.status, "CONVERTED");
    if (!canApprove && !canReject && !canConvert && !canDefect && !message) return null;

    return (
        <div className="flex flex-wrap items-center gap-2">
            {canConvert && (
                <button type="button" onClick={() => setDialog("convert")} className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-4 font-medium text-white hover:bg-primary-700">
                    <ArrowRightCircle className="size-4 rtl:rotate-180" />
                    Convert to Work Order
                </button>
            )}
            {canDefect && (
                <button
                    type="button"
                    onClick={() => setDialog("defect")}
                    title={request.dlp?.reason}
                    className="inline-flex h-10 items-center gap-2 rounded-control border border-success-line bg-success-soft px-4 font-medium text-success-ink hover:opacity-90"
                >
                    <ShieldCheck className="size-4" />
                    Convert to Defect (DLP)
                </button>
            )}
            {canApprove && (
                <button type="button" onClick={approve} disabled={pending} className="inline-flex h-10 items-center gap-2 rounded-control border border-border bg-surface px-4 font-medium text-ink-2 hover:bg-bg disabled:opacity-60">
                    {pending ? <Loader2 className="size-4 animate-spin" /> : <ThumbsUp className="size-4" />}
                    Approve
                </button>
            )}
            {canReject && (
                <button type="button" onClick={() => setDialog("reject")} className="inline-flex h-10 items-center gap-2 rounded-control border border-danger-line bg-surface px-4 font-medium text-danger-ink hover:bg-danger-soft">
                    <XCircle className="size-4" />
                    Reject
                </button>
            )}

            {/* Messages (approve error / convert success) */}
            {(error || message) && (
                <p
                    role={error ? "alert" : "status"}
                    className={cn(
                        "fixed end-6 bottom-6 z-50 flex items-center gap-2 rounded-control border px-4 py-3 text-small font-medium shadow-pop",
                        error ? "border-danger-line bg-danger-soft text-danger-ink" : "border-success-line bg-success-soft text-success-ink"
                    )}
                >
                    {!error && <CheckCircle2 className="size-4" />}
                    {error ?? message}
                    <button type="button" onClick={() => (error ? setError(null) : setMessage(null))} className="ms-3 underline">
                        Close
                    </button>
                </p>
            )}

            {/* Reject with a reason */}
            <Modal open={dialog === "reject"} onClose={() => setDialog(null)} className="max-w-xl" icon={XCircle} title="Reject request" description={request.requestNumber}>
                {dialog === "reject" && <RejectForm requestId={request.id} onCancel={() => setDialog(null)} onDone={() => setDialog(null)} />}
            </Modal>

            {/* Convert to a DLP defect (Step 36); mounts only while open */}
            {defectCategories && (
                <Modal open={dialog === "defect"} onClose={() => setDialog(null)} className="max-w-2xl" icon={ShieldCheck} title="Convert to Defect" description={`${request.requestNumber} • ${request.title}`}>
                    {dialog === "defect" && (
                        <ConvertRequestForm
                            request={request}
                            categories={defectCategories}
                            onCancel={() => setDialog(null)}
                            onDone={(text) => {
                                setDialog(null);
                                setMessage(text);
                            }}
                        />
                    )}
                </Modal>
            )}

            {/* Convert: the Add Work Order form, pre-filled; mounts only while open */}
            {workOrderOptions && (
                <Modal open={dialog === "convert"} onClose={() => setDialog(null)} className="max-w-4xl" icon={ArrowRightCircle} title="Convert to Work Order" description={`${request.requestNumber} • ${request.title}`}>
                    {dialog === "convert" && (
                        <WorkOrderForm
                            options={workOrderOptions}
                            fromRequest={{ id: request.id, values: workOrderValuesFromRequest(request) }}
                            onCancel={() => setDialog(null)}
                            onSaved={(_values, woNumber) => {
                                setDialog(null);
                                setMessage(`${woNumber ?? "Work order"} created from ${request.requestNumber}`);
                            }}
                        />
                    )}
                </Modal>
            )}
        </div>
    );
}

// Reason dialog body (required, 5–1000 characters)
function RejectForm({ requestId, onCancel, onDone }: { requestId: string; onCancel: () => void; onDone: () => void }) {
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<RejectFormValues>({ resolver: zodResolver(rejectFormSchema), defaultValues: { reason: "" } });

    const onSubmit = async (v: RejectFormValues) => {
        const result = await rejectWorkRequest(requestId, v.reason);
        if (!result.ok) return setError("root", { message: result.error });
        onDone();
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col">
            <div className="p-6">
                <Field label="Reason" htmlFor="reason" required error={errors.reason?.message} hint="The requester sees this reason">
                    <textarea id="reason" rows={4} {...register("reason")} aria-invalid={!!errors.reason} className={cn(inputClass, "py-2")} />
                </Field>
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-border bg-bg/60 px-6 py-4">
                {errors.root && <p role="alert" className="me-auto text-small font-medium text-danger">{errors.root.message}</p>}
                <button type="button" onClick={onCancel} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                    Back
                </button>
                <button type="submit" disabled={isSubmitting} className="inline-flex h-10 items-center gap-2 rounded-control bg-danger px-5 font-medium text-white hover:opacity-90 disabled:opacity-60">
                    {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                    Reject
                </button>
            </div>
        </form>
    );
}
