"use client";
/**
 * File: features/leasing/components/contract-step-dialogs.tsx
 * Purpose: Modal bodies of the contract steps (Step 38b-2). The API checks every rule (lease-rules.ts); the inputs only
 *          limit the date pickers and the API's message is shown in the footer:
 *          - Sign: signed on (≤ today) + optional registration number / date
 *          - Activate: a start date still ahead → a clear message instead of the form (the API's "starts in N days");
 *            move-in between the start date and today; a missing registration → a warning; after saving the API's
 *            warnings are shown (the Master Tenant was added / lease dates updated)
 *          - Notice: notice date (≤ today), planned end, reason ≥ 10
 *          - Terminate / Close as expired: end day (≤ today), reason (terminate ≥ 10, optional note to close);
 *            after saving the API's message — "the tenant no longer lives in this unit" when only the contract closed
 *          - Renew: term (empty = the same length), new rent / fee (empty = the same) → the renewal's page
 */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Info, Loader2, TriangleAlert } from "lucide-react";
import FormattedDate from "@/components/ui/formatted-date";
import Field, { inputClass } from "@/components/ui/form/field";
import { cn } from "@/lib/utils";
import { activateContract, expireContract, giveNotice, renewContract, signContract, terminateContract } from "../actions";
import {
    activateFormSchema,
    endFormSchema,
    noticeFormSchema,
    renewFormSchema,
    signFormSchema,
    type ActivateFormValues,
    type EndFormValues,
    type NoticeFormValues,
    type RenewFormValues,
    type SignFormValues,
} from "../schema";
import type { Contract } from "../types";

type StepProps = { contract: Contract; today: string; onClose: () => void };

// ---------- Shared footer ----------

function Footer({ error, pending, label, danger, onClose }: { error?: string; pending: boolean; label: string; danger?: boolean; onClose: () => void }) {
    return (
        <div className="flex items-center justify-end gap-2 border-t border-border bg-bg/60 px-6 py-4">
            {error && <p role="alert" className="me-auto text-small font-medium text-danger">{error}</p>}
            <button type="button" onClick={onClose} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                Back
            </button>
            <button
                type="submit"
                disabled={pending}
                className={cn("inline-flex h-10 items-center gap-2 rounded-control px-5 font-medium text-white disabled:opacity-60", danger ? "bg-danger hover:opacity-90" : "bg-primary-600 hover:bg-primary-700")}
            >
                {pending && <Loader2 className="size-4 animate-spin" />}
                {label}
            </button>
        </div>
    );
}

// After saving: what the API said (success, or "only the contract closed" as a warning)
function Done({ message, warn, onClose }: { message: string; warn?: boolean; onClose: () => void }) {
    return (
        <div className="flex flex-col">
            <p role="status" className={cn("m-6 flex items-start gap-2 rounded-control border px-4 py-3 text-small font-medium", warn ? "border-warning-line bg-warning-soft text-warning-ink" : "border-success-line bg-success-soft text-success-ink")}>
                {warn ? <TriangleAlert className="mt-0.5 size-4 shrink-0" /> : <CheckCircle2 className="mt-0.5 size-4 shrink-0" />}
                {message}
            </p>
            <div className="flex justify-end border-t border-border bg-bg/60 px-6 py-4">
                <button type="button" onClick={onClose} className="h-10 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700">
                    Close
                </button>
            </div>
        </div>
    );
}

// ---------- Sign ----------

export function SignDialog({ contract, today, onClose }: StepProps) {
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<SignFormValues>({
        resolver: zodResolver(signFormSchema),
        defaultValues: { signedOn: today, registrationNumber: contract.registrationNumber ?? "", registrationDate: contract.registrationDate ?? "" },
    });
    const onSubmit = async (v: SignFormValues) => {
        const result = await signContract(contract.id, { signedOn: v.signedOn, registrationNumber: v.registrationNumber || null, registrationDate: v.registrationDate || null });
        if (!result.ok) return setError("root", { message: result.error });
        onClose();
    };
    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col">
            <div className="space-y-4 p-6">
                <p className="text-small text-ink-2">Both parties signed. Upload the signed copy under Documents. The terms can&apos;t change after this.</p>
                <Field label="Signed on" htmlFor="signedOn" required error={errors.signedOn?.message}>
                    <input id="signedOn" type="date" max={today} {...register("signedOn")} className={cn(inputClass, "h-10")} />
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Registration no." htmlFor="registrationNumber" hint="Optional — add it when registered">
                        <input id="registrationNumber" {...register("registrationNumber")} className={cn(inputClass, "h-10")} />
                    </Field>
                    <Field label="Registered on" htmlFor="registrationDate" error={errors.registrationDate?.message}>
                        <input id="registrationDate" type="date" {...register("registrationDate")} className={cn(inputClass, "h-10")} />
                    </Field>
                </div>
            </div>
            <Footer error={errors.root?.message} pending={isSubmitting} label="Mark signed" onClose={onClose} />
        </form>
    );
}

// ---------- Activate ----------

export function ActivateDialog({ contract, today, onClose }: StepProps) {
    const [done, setDone] = useState<string | null>(null);
    const lease = contract.kind === "TENANT_LEASE";
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<ActivateFormValues>({ resolver: zodResolver(activateFormSchema), defaultValues: { moveInDate: today } });

    // The start date is still ahead (from the API) → say so, no form
    if (contract.expiry.state === "not-started" && (contract.expiry.startsIn ?? 0) > 0) {
        return (
            <div className="flex flex-col">
                <p className="m-6 flex items-start gap-2 rounded-control border border-primary-100 bg-primary-50 px-4 py-3 text-small text-primary-700">
                    <Info className="mt-0.5 size-4 shrink-0" />
                    <span>
                        This contract starts on <FormattedDate value={contract.startDate} /> (in {contract.expiry.startsIn} day{contract.expiry.startsIn === 1 ? "" : "s"}). Activate it on or after that day —
                        until then it stays signed.
                    </span>
                </p>
                <div className="flex justify-end border-t border-border bg-bg/60 px-6 py-4">
                    <button type="button" onClick={onClose} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                        Close
                    </button>
                </div>
            </div>
        );
    }
    if (done) return <Done message={done} onClose={onClose} />;

    const onSubmit = async (v: ActivateFormValues) => {
        const result = await activateContract(contract.id, v.moveInDate);
        if (!result.ok) return setError("root", { message: result.error });
        const what = lease ? (contract.renewalOf ? "Renewal active — the tenant's lease dates were updated." : "Lease active — the Master Tenant and their stay are recorded under Users.") : "Agreement active.";
        setDone([what, ...result.data.warnings].join(" "));
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col">
            <div className="space-y-4 p-6">
                <p className="text-small text-ink-2">
                    {lease
                        ? contract.renewalOf
                            ? "The renewal starts: the same tenant stays, with the new lease dates."
                            : contract.resident
                              ? `${contract.resident.name} already lives here — only their lease dates are set.`
                              : `${contract.tenantParty?.contactName ?? contract.tenantParty?.name ?? "The tenant"} becomes the unit's Master Tenant from the move-in day.`
                        : "The agreement starts."}
                </p>
                {!contract.registrationNumber && (
                    <p className="flex items-start gap-2 rounded-control border border-warning-line bg-warning-soft px-3 py-2 text-small text-warning-ink">
                        <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                        No lease registration number yet (Ministry of Municipality). Add it when the lease is registered.
                    </p>
                )}
                <Field label={lease ? "Move-in day" : "Start day"} htmlFor="moveInDate" required error={errors.moveInDate?.message} hint="Between the start date and today">
                    <input id="moveInDate" type="date" min={contract.startDate} max={today} {...register("moveInDate")} className={cn(inputClass, "h-10")} />
                </Field>
            </div>
            <Footer error={errors.root?.message} pending={isSubmitting} label="Activate" onClose={onClose} />
        </form>
    );
}

// ---------- Notice ----------

export function NoticeDialog({ contract, today, onClose }: StepProps) {
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<NoticeFormValues>({ resolver: zodResolver(noticeFormSchema), defaultValues: { noticeGivenOn: today, plannedEndDate: "", reason: "" } });
    const onSubmit = async (v: NoticeFormValues) => {
        const result = await giveNotice(contract.id, v);
        if (!result.ok) return setError("root", { message: result.error });
        onClose();
    };
    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col">
            <div className="space-y-4 p-6">
                <p className="text-small text-ink-2">
                    The contract stays active until the move-out; terminate it on the day. Notice period: {contract.noticeMonths} month(s). It ends at the latest on <FormattedDate value={contract.endDate} />.
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Notice given on" htmlFor="noticeGivenOn" required error={errors.noticeGivenOn?.message}>
                        <input id="noticeGivenOn" type="date" max={today} {...register("noticeGivenOn")} className={cn(inputClass, "h-10")} />
                    </Field>
                    <Field label="Planned end" htmlFor="plannedEndDate" required error={errors.plannedEndDate?.message}>
                        <input id="plannedEndDate" type="date" max={contract.endDate} {...register("plannedEndDate")} className={cn(inputClass, "h-10")} />
                    </Field>
                </div>
                <Field label="Reason" htmlFor="reason" required error={errors.reason?.message}>
                    <textarea id="reason" rows={3} {...register("reason")} className={cn(inputClass, "py-2")} />
                </Field>
            </div>
            <Footer error={errors.root?.message} pending={isSubmitting} label="Record notice" onClose={onClose} />
        </form>
    );
}

// ---------- Terminate / Close as expired ----------

export function EndDialog({ contract, today, mode, onClose }: StepProps & { mode: "terminate" | "expire" }) {
    const [done, setDone] = useState<{ message: string; movedOut: boolean } | null>(null);
    const terminate = mode === "terminate";
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<EndFormValues>({
        resolver: zodResolver(endFormSchema(terminate)),
        defaultValues: { endedOn: terminate ? today : (contract.plannedEndDate ?? contract.endDate), reason: "" },
    });
    // The API's own message; when only the contract closed (the tenant no longer lives here) it is a warning
    if (done) return <Done message={done.movedOut ? done.message : `${done.message}. Only the contract was closed — nobody was moved out.`} warn={!done.movedOut} onClose={onClose} />;

    const onSubmit = async (v: EndFormValues) => {
        const result = terminate ? await terminateContract(contract.id, { endedOn: v.endedOn, reason: v.reason }) : await expireContract(contract.id, { endedOn: v.endedOn, note: v.reason || null });
        if (!result.ok) return setError("root", { message: result.error });
        setDone({ message: result.data.message, movedOut: result.data.movedOut || contract.kind === "MANAGEMENT" });
    };

    const lease = contract.kind === "TENANT_LEASE";
    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col">
            <div className="space-y-4 p-6">
                <p className="text-small text-ink-2">
                    {lease
                        ? contract.resident
                            ? `${contract.resident.name} moves out on the end day (Users → resident becomes inactive, the stay closes).`
                            : "The contract closes; no resident is linked to it."
                        : terminate
                          ? "The management agreement ends early."
                          : "The agreement's end date has passed — close it."}
                </p>
                <Field label={terminate ? "End day" : "Ended on"} htmlFor="endedOn" required error={errors.endedOn?.message} hint="Today or earlier — give notice for a future end">
                    <input id="endedOn" type="date" max={today} {...register("endedOn")} className={cn(inputClass, "h-10")} />
                </Field>
                <Field label={terminate ? "Reason" : "Note"} htmlFor="reason" required={terminate} error={errors.reason?.message}>
                    <textarea id="reason" rows={3} {...register("reason")} className={cn(inputClass, "py-2")} />
                </Field>
            </div>
            <Footer error={errors.root?.message} pending={isSubmitting} label={terminate ? "Terminate" : "Close as expired"} danger={terminate} onClose={onClose} />
        </form>
    );
}

// ---------- Renew ----------

export function RenewDialog({ contract, onClose }: Omit<StepProps, "today">) {
    const router = useRouter();
    const lease = contract.kind === "TENANT_LEASE";
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<RenewFormValues>({ resolver: zodResolver(renewFormSchema), defaultValues: { termMonths: "", amount: "" } });
    const onSubmit = async (v: RenewFormValues) => {
        const amount = v.amount ? Number(v.amount) : null;
        const result = await renewContract(contract.id, { termMonths: v.termMonths ? Number(v.termMonths) : undefined, ...(lease ? { monthlyRent: amount } : { feeValue: amount }) });
        if (!result.ok) return setError("root", { message: result.error });
        router.push(`/contracts/${result.data.id}`);
    };
    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col">
            <div className="space-y-4 p-6">
                <p className="text-small text-ink-2">A new draft starts the day after <FormattedDate value={contract.endDate} /> with the same terms. Sign and activate it on its page.</p>
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Term (months)" htmlFor="termMonths" error={errors.termMonths?.message} hint="Empty = the same length">
                        <input id="termMonths" inputMode="numeric" {...register("termMonths")} className={cn(inputClass, "h-10")} />
                    </Field>
                    <Field label={lease ? "New monthly rent (QAR)" : "New fee"} htmlFor="amount" error={errors.amount?.message} hint="Empty = the same">
                        <input id="amount" inputMode="decimal" {...register("amount")} className={cn(inputClass, "h-10")} />
                    </Field>
                </div>
            </div>
            <Footer error={errors.root?.message} pending={isSubmitting} label="Draft renewal" onClose={onClose} />
        </form>
    );
}
