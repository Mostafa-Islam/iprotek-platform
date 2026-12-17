"use client";
/**
 * File: features/services/components/request-actions.tsx
 * Purpose: The steps of one service request (Step 43): approve, reject, assign a staff member or a vendor, start, done, charge, cancel —
 *          only the moves the flow and the user's permissions allow (status.ts). variant "menu" = the list's ⋯; "buttons" = the request
 *          page. Steps without a question run at once; the others open a small dialog. The API checks again.
 */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Ban, Banknote, CheckCircle2, Eye, Loader2, Play, ThumbsDown, ThumbsUp, Undo2, UserCheck, type LucideIcon } from "lucide-react";
import DialogFooter from "@/components/ui/dialog-footer";
import Field, { inputClass } from "@/components/ui/form/field";
import Modal from "@/components/ui/modal";
import RowMenu from "@/components/ui/row-menu";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import { moveRequest } from "../actions";
import { requestSteps, type RequestStep } from "../status";
import type { RequestCan, RequestFormOptions, ServiceRequest } from "../types";

// field = the dialog's text; none = runs at once (assign has its own field)
const STEP: Record<RequestStep, { label: string; icon: LucideIcon; danger?: boolean; main?: boolean; field?: { label: string; required: boolean; hint: string } }> = {
    approve: { label: "Approve", icon: ThumbsUp, main: true },
    reject: { label: "Reject", icon: ThumbsDown, danger: true, field: { label: "Reason", required: true, hint: "Shown to the resident" } },
    assign: { label: "Assign", icon: UserCheck, main: true },
    start: { label: "Start", icon: Play, main: true },
    done: { label: "Mark done", icon: CheckCircle2, main: true, field: { label: "Note", required: false, hint: "Optional — shown to the resident. Photos can be added on the request page" } },
    charge: { label: "Mark as charged", icon: Banknote },
    uncharge: { label: "Not charged", icon: Undo2 },
    cancel: { label: "Cancel request", icon: Ban, danger: true, field: { label: "Reason", required: true, hint: "Shown to the resident" } },
};

type RequestActionsProps = { request: ServiceRequest; can: RequestCan; options: RequestFormOptions; variant: "menu" | "buttons" };

export default function RequestActions({ request, can, options, variant }: RequestActionsProps) {
    const router = useRouter();
    const [step, setStep] = useState<RequestStep | null>(null);
    const { pending, error, setError, run } = useAction();
    const steps = requestSteps(request, can);

    const choose = (s: RequestStep) => {
        setError(null);
        if (s === "assign" || STEP[s].field) return setStep(s);
        if (s === "charge" || s === "uncharge") return run(() => moveRequest(request.id, "charge", { charged: s === "charge" }));
        run(() => moveRequest(request.id, s));
    };

    const dialog = (
        <Modal open={!!step} onClose={() => setStep(null)} className="max-w-lg" title={step ? STEP[step].label : ""} description={`${request.code} · ${request.serviceName} · ${request.residentName} (${request.unitNumber})`}>
            {step === "assign" ? <AssignForm request={request} options={options} onClose={() => setStep(null)} /> : step && <TextForm id={request.id} step={step} onClose={() => setStep(null)} />}
        </Modal>
    );
    // Error of a step that has no dialog
    const problem = error && !step && (
        <p role="alert" className="fixed end-6 bottom-6 z-50 rounded-control border border-danger-line bg-danger-soft px-4 py-3 text-small font-medium text-danger-ink shadow-pop">
            {error}
            <button type="button" onClick={() => setError(null)} className="ms-3 underline">
                Close
            </button>
        </p>
    );

    if (variant === "menu") {
        return (
            <>
                <RowMenu
                    items={[
                        { label: "Open", icon: Eye, onSelect: () => router.push(`/service-requests/${request.id}`) },
                        ...steps.map((s) => ({ label: s === "assign" && request.assigneeName ? "Assign someone else" : STEP[s].label, icon: STEP[s].icon, danger: STEP[s].danger, onSelect: () => choose(s) })),
                    ]}
                />
                {dialog}
                {problem}
            </>
        );
    }

    return (
        <>
            <div className="flex flex-wrap gap-2">
                {steps.map((s) => {
                    const Icon = STEP[s].icon;
                    const main = STEP[s].main && !(s === "assign" && request.assigneeName);
                    return (
                        <button
                            key={s}
                            type="button"
                            disabled={pending}
                            onClick={() => choose(s)}
                            className={cn(
                                "inline-flex h-9 items-center gap-2 rounded-control px-4 text-small font-medium disabled:opacity-60",
                                main ? "bg-primary-600 text-white hover:bg-primary-700" : "border border-border bg-surface text-ink-2 hover:bg-bg",
                                STEP[s].danger && "text-danger-ink",
                            )}
                        >
                            {pending ? <Loader2 className="size-4 animate-spin" /> : <Icon className="size-4" />}
                            {s === "assign" && request.assigneeName ? "Assign someone else" : STEP[s].label}
                        </button>
                    );
                })}
            </div>
            {dialog}
            {problem}
        </>
    );
}

// Reject / cancel (reason) · done (note)
function TextForm({ id, step, onClose }: { id: string; step: RequestStep; onClose: () => void }) {
    const [text, setText] = useState("");
    const { pending, error, run } = useAction();
    const field = STEP[step].field!;
    return (
        <form
            onSubmit={(e) => {
                e.preventDefault();
                run(() => moveRequest(id, step as "reject" | "cancel" | "done", step === "done" ? { notes: text.trim() || null } : { reason: text }), onClose);
            }}
        >
            <div className="p-6">
                <Field label={field.label} htmlFor="text" required={field.required} hint={field.hint}>
                    <textarea id="text" rows={3} value={text} maxLength={1000} onChange={(e) => setText(e.target.value)} className={cn(inputClass, "py-2")} />
                </Field>
            </div>
            <DialogFooter label={STEP[step].label} danger={STEP[step].danger} pending={pending} error={error} disabled={field.required && text.trim().length < 3} onClose={onClose} />
        </form>
    );
}

// One list: staff, then vendors ("staff:<id>" / "vendor:<id>")
function AssignForm({ request, options, onClose }: { request: ServiceRequest; options: RequestFormOptions; onClose: () => void }) {
    const [who, setWho] = useState(request.staffId ? `staff:${request.staffId}` : request.vendorId ? `vendor:${request.vendorId}` : "");
    const { pending, error, run } = useAction();
    const [kind, id] = who.split(":");
    return (
        <form
            onSubmit={(e) => {
                e.preventDefault();
                run(() => moveRequest(request.id, "assign", kind === "staff" ? { staffId: id } : { vendorId: id }), onClose);
            }}
        >
            <div className="p-6">
                <Field label="Who does it?" htmlFor="who" required hint={options.vendors.length ? "A staff member with a login sees it in their list" : "Vendors come with the Asset & Maintenance module"}>
                    <select id="who" value={who} onChange={(e) => setWho(e.target.value)} className={cn(inputClass, "h-10")}>
                        <option value="">Choose…</option>
                        <optgroup label="Staff">
                            {options.staff.map((s) => (
                                <option key={s.id} value={`staff:${s.id}`}>
                                    {s.name} — {s.jobTitle}
                                </option>
                            ))}
                        </optgroup>
                        {options.vendors.length > 0 && (
                            <optgroup label="Vendors">
                                {options.vendors.map((v) => (
                                    <option key={v.id} value={`vendor:${v.id}`}>
                                        {v.name}
                                    </option>
                                ))}
                            </optgroup>
                        )}
                    </select>
                </Field>
            </div>
            <DialogFooter label="Assign" pending={pending} error={error} disabled={!id} onClose={onClose} />
        </form>
    );
}
