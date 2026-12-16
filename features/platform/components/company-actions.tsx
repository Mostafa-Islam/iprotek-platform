"use client";
/**
 * File: features/platform/components/company-actions.tsx
 * Purpose: Buttons on a company's page (by the platform role):
 *          Enter company (support visit: read-only for Platform Support, full access for Platform Owner with a
 *          required reason ≥ 10 characters), Edit (profile), Send test email (Platform Owner, Step 41), Suspend (reason) /
 *          Activate.
 */
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Ban, CheckCircle2, Eye, Loader2, LogIn, Mail, Pencil, ShieldAlert } from "lucide-react";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Field, { inputClass } from "@/components/ui/form/field";
import Modal from "@/components/ui/modal";
import { cn } from "@/lib/utils";
import { enterCompany, sendTestEmail, setCompanyStatus } from "../actions";
import { enterSchema, suspendSchema, testEmailSchema } from "../schema";
import type { CompanyDetail, CompanyPermissions } from "../types";
import CompanyForm from "./company-form";

export default function CompanyActions({ company, can }: { company: CompanyDetail; can: CompanyPermissions }) {
    const [dialog, setDialog] = useState<"enter" | "edit" | "suspend" | "activate" | "email" | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();
    const suspended = company.status === "INACTIVE";

    // Activate again (confirm)
    const activate = () =>
        startTransition(async () => {
            const result = await setCompanyStatus(company.id, "ACTIVE");
            if (!result.ok) return setError(result.error);
            setDialog(null);
        });

    const open = (d: typeof dialog) => {
        setError(null);
        setDialog(d);
    };

    return (
        <div className="flex flex-wrap items-center gap-2">
            {can.edit && (
                <button type="button" onClick={() => open("edit")} className="inline-flex h-10 items-center gap-2 rounded-control border border-border bg-surface px-4 font-medium text-ink-2 hover:bg-bg">
                    <Pencil className="size-4" />
                    Edit
                </button>
            )}
            {can.testEmail && (
                <button type="button" onClick={() => open("email")} className="inline-flex h-10 items-center gap-2 rounded-control border border-border bg-surface px-4 font-medium text-ink-2 hover:bg-bg">
                    <Mail className="size-4" />
                    Send test email
                </button>
            )}
            {can.suspend &&
                (suspended ? (
                    <button type="button" onClick={() => open("activate")} className="inline-flex h-10 items-center gap-2 rounded-control border border-success-line bg-success-soft px-4 font-medium text-success-ink hover:bg-success-line">
                        <CheckCircle2 className="size-4" />
                        Activate
                    </button>
                ) : (
                    <button type="button" onClick={() => open("suspend")} className="inline-flex h-10 items-center gap-2 rounded-control border border-danger-line bg-surface px-4 font-medium text-danger hover:bg-danger-soft">
                        <Ban className="size-4" />
                        Suspend
                    </button>
                ))}
            {can.enter && (
                <button type="button" onClick={() => open("enter")} className="inline-flex h-10 items-center gap-2 rounded-control bg-platform px-5 font-medium text-white hover:bg-platform-2">
                    <LogIn className="size-4 rtl:rotate-180" />
                    Enter company
                </button>
            )}

            {/* ---------- Edit ---------- */}
            <Modal open={dialog === "edit"} onClose={() => setDialog(null)} className="max-w-3xl" icon={Pencil} title={`Edit ${company.name}`} description={company.code}>
                {dialog === "edit" && <CompanyForm company={company} onCancel={() => setDialog(null)} onSaved={() => setDialog(null)} />}
            </Modal>

            {/* ---------- Test email ---------- */}
            <Modal open={dialog === "email"} onClose={() => setDialog(null)} className="max-w-lg" icon={Mail} title="Send test email" description={`With the sender name and reply-to of ${company.name}`}>
                {dialog === "email" && <TestEmailForm companyId={company.id} onClose={() => setDialog(null)} />}
            </Modal>

            {/* ---------- Suspend (reason) ---------- */}
            <Modal open={dialog === "suspend"} onClose={() => setDialog(null)} className="max-w-lg" icon={Ban} title={`Suspend ${company.name}?`} description="Its users can't log in until it is activated again. No data is deleted.">
                {dialog === "suspend" && <SuspendForm companyId={company.id} onDone={() => setDialog(null)} />}
            </Modal>

            {/* ---------- Activate ---------- */}
            <ConfirmDialog
                open={dialog === "activate"}
                title={`Activate ${company.name}?`}
                message="Its users can log in again."
                confirmLabel="Activate"
                pending={pending}
                error={error}
                onConfirm={activate}
                onClose={() => setDialog(null)}
            />

            {/* ---------- Enter company ---------- */}
            <Modal
                open={dialog === "enter"}
                onClose={() => setDialog(null)}
                className="max-w-lg"
                icon={can.mode === "FULL" ? ShieldAlert : Eye}
                title={`Enter ${company.name}`}
                description={can.mode === "FULL" ? "Full access: you can change data. Everything you do is logged." : "Read-only: you can look but not change anything. Everything you open is logged."}
            >
                {dialog === "enter" && <EnterForm companyId={company.id} full={can.mode === "FULL"} onCancel={() => setDialog(null)} />}
            </Modal>
        </div>
    );
}

// Address → a test email in the company's outbox
function TestEmailForm({ companyId, onClose }: { companyId: string; onClose: () => void }) {
    const [sentTo, setSentTo] = useState<string | null>(null);
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<{ to: string }>({ resolver: zodResolver(testEmailSchema), defaultValues: { to: "" } });

    const onSubmit = async ({ to }: { to: string }) => {
        const result = await sendTestEmail(companyId, to);
        if (!result.ok) return setError("root", { message: result.error });
        setSentTo(to);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 p-6">
            <Field label="Send to" htmlFor="testTo" required error={errors.to?.message}>
                <input id="testTo" type="email" dir="ltr" {...register("to")} aria-invalid={!!errors.to} className={cn(inputClass, "h-10")} />
            </Field>
            {sentTo && (
                <p role="status" className="text-small text-success-ink">
                    Queued for <span dir="ltr">{sentTo}</span> — it is sent within a minute. The result is in the company&apos;s Email Log.
                </p>
            )}
            <div className="flex items-center justify-end gap-2">
                {errors.root && <p role="alert" className="me-auto text-small font-medium text-danger">{errors.root.message}</p>}
                <button type="button" onClick={onClose} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                    Close
                </button>
                <button type="submit" disabled={isSubmitting} className="inline-flex h-10 items-center gap-2 rounded-control bg-platform px-5 font-medium text-white hover:bg-platform-2 disabled:opacity-60">
                    {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                    Send
                </button>
            </div>
        </form>
    );
}

// Reason → suspend
function SuspendForm({ companyId, onDone }: { companyId: string; onDone: () => void }) {
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<{ reason: string }>({ resolver: zodResolver(suspendSchema), defaultValues: { reason: "" } });

    const onSubmit = async ({ reason }: { reason: string }) => {
        const result = await setCompanyStatus(companyId, "INACTIVE", reason);
        if (!result.ok) return setError("root", { message: result.error });
        onDone();
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 p-6">
            <Field label="Reason" htmlFor="reason" required error={errors.reason?.message} hint="Shown on the company's page (e.g. unpaid invoice, contract ended)">
                <textarea id="reason" rows={3} {...register("reason")} aria-invalid={!!errors.reason} className={cn(inputClass, "py-2")} />
            </Field>
            <div className="flex items-center justify-end gap-2">
                {errors.root && <p role="alert" className="me-auto text-small font-medium text-danger">{errors.root.message}</p>}
                <button type="button" onClick={onDone} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                    Cancel
                </button>
                <button type="submit" disabled={isSubmitting} className="inline-flex h-10 items-center gap-2 rounded-control bg-danger px-5 font-medium text-white hover:opacity-90 disabled:opacity-60">
                    {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                    Suspend
                </button>
            </div>
        </form>
    );
}

// Reason (required for full access) → start the visit; the action opens the company portal
function EnterForm({ companyId, full, onCancel }: { companyId: string; full: boolean; onCancel: () => void }) {
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<{ reason: string }>({ resolver: zodResolver(enterSchema(full)), defaultValues: { reason: "" } });

    // On success the Server Action redirects (nothing to do here)
    const onSubmit = async ({ reason }: { reason: string }) => {
        const result = await enterCompany(companyId, reason);
        if (!result.ok) setError("root", { message: result.error });
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 p-6">
            <Field
                label="Reason"
                htmlFor="enterReason"
                required={full}
                error={errors.reason?.message}
                hint={full ? "Required for full access, e.g. a ticket number and what you will change" : "Optional, e.g. a ticket number"}
            >
                <textarea id="enterReason" rows={3} {...register("reason")} aria-invalid={!!errors.reason} className={cn(inputClass, "py-2")} />
            </Field>
            <p className="text-caption text-ink-3">The visit lasts 1 hour. Use Exit in the banner to end it sooner.</p>
            <div className="flex items-center justify-end gap-2">
                {errors.root && <p role="alert" className="me-auto text-small font-medium text-danger">{errors.root.message}</p>}
                <button type="button" onClick={onCancel} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                    Cancel
                </button>
                <button type="submit" disabled={isSubmitting} className="inline-flex h-10 items-center gap-2 rounded-control bg-platform px-5 font-medium text-white hover:bg-platform-2 disabled:opacity-60">
                    {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                    Enter
                </button>
            </div>
        </form>
    );
}
