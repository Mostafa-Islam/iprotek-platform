"use client";
/**
 * File: features/maintenance/work-requests/components/requester-actions.tsx
 * Purpose: The requester's buttons on their own Submitted request: Edit (same form, + photos) and
 *          Withdraw (→ Cancelled, locked afterwards). Hidden once it is approved / rejected / converted.
 */
import { useState, useTransition } from "react";
import { ClipboardList, Pencil, Undo2 } from "lucide-react";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Modal from "@/components/ui/modal";
import { cancelWorkRequest } from "../actions";
import type { WorkRequest, WorkRequestFormOptions } from "../types";
import WorkRequestForm from "./work-request-form";
import { Tx } from "@/i18n/tx";

export default function RequesterActions({ request, options }: { request: WorkRequest; options?: WorkRequestFormOptions }) {
    const [editing, setEditing] = useState(false);
    const [confirm, setConfirm] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    const withdraw = () =>
        startTransition(async () => {
            const result = await cancelWorkRequest(request.id);
            if (!result.ok) return setError(result.error);
            setConfirm(false);
        });

    return (
        <div className="flex flex-wrap items-center gap-2">
            {options && (
                <button type="button" onClick={() => setEditing(true)} className="inline-flex h-10 items-center gap-2 rounded-control border border-border bg-surface px-4 font-medium text-ink-2 hover:bg-bg">
                    <Pencil className="size-4" />
                    <Tx>Edit</Tx>
                </button>
            )}
            <button
                type="button"
                onClick={() => {
                    setError(null);
                    setConfirm(true);
                }}
                className="inline-flex h-10 items-center gap-2 rounded-control border border-danger-line bg-surface px-4 font-medium text-danger-ink hover:bg-danger-soft"
            >
                <Undo2 className="size-4" />
                <Tx>Withdraw</Tx>
            </button>

            <ConfirmDialog
                open={confirm}
                title="Withdraw request"
                message={
                    <>
                        <Tx>Withdraw</Tx> <span className="font-semibold text-ink">{request.requestNumber}</span><Tx>? It will be marked as cancelled and can&apos;t be changed afterwards.</Tx>
                    </>
                }
                confirmLabel="Withdraw"
                pending={pending}
                error={error}
                onConfirm={withdraw}
                onClose={() => setConfirm(false)}
            />

            {options && (
                <Modal open={editing} onClose={() => setEditing(false)} className="max-w-3xl" icon={ClipboardList} title="Edit Request" description={request.requestNumber}>
                    {editing && <WorkRequestForm options={options} request={request} onCancel={() => setEditing(false)} onSaved={() => setEditing(false)} />}
                </Modal>
            )}
        </div>
    );
}
