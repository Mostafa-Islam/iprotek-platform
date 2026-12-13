"use client";
/**
 * File: features/leasing/components/party-actions.tsx
 * Purpose: Header buttons of the party page: Edit (leasing.edit — the page then has the full ID numbers) and Delete
 *          (leasing.delete; the API refuses a party used by contracts or enquiries → "deactivate it instead").
 */
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Trash2, UsersRound } from "lucide-react";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Modal from "@/components/ui/modal";
import { deleteParty } from "../actions";
import type { PartyDetail } from "../types";
import PartyForm from "./party-form";

export default function PartyActions({ party, canEdit, canDelete }: { party: PartyDetail; canEdit: boolean; canDelete: boolean }) {
    const router = useRouter();
    const [dialog, setDialog] = useState<"edit" | "delete" | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();
    const secondary = "inline-flex h-9 items-center gap-2 rounded-control border border-border bg-surface px-4 text-small font-medium text-ink-2 hover:bg-bg";

    const remove = () =>
        startTransition(async () => {
            const result = await deleteParty(party.id);
            if (!result.ok) return setError(result.error);
            router.push("/leasing/parties");
        });

    return (
        <div className="flex gap-2">
            {/* Edit needs the full ID numbers — only when the API sent them */}
            {canEdit && !party.idNumbersMasked && (
                <button type="button" onClick={() => setDialog("edit")} className={secondary}>
                    <Pencil className="size-4" />
                    Edit
                </button>
            )}
            {canDelete && (
                <button type="button" onClick={() => setDialog("delete")} className={`${secondary} text-danger-ink`}>
                    <Trash2 className="size-4" />
                    Delete
                </button>
            )}

            {dialog === "edit" && (
                <Modal open onClose={() => setDialog(null)} className="max-w-3xl" icon={UsersRound} title={`Edit ${party.code}`}>
                    <PartyForm party={party} onCancel={() => setDialog(null)} onSaved={() => setDialog(null)} />
                </Modal>
            )}
            <ConfirmDialog
                open={dialog === "delete"}
                title="Delete party?"
                message={`${party.code} ${party.name} will be deleted. A party on contracts or enquiries is kept — deactivate it instead.`}
                confirmLabel="Delete"
                pending={pending}
                error={error}
                onConfirm={remove}
                onClose={() => {
                    setDialog(null);
                    setError(null);
                }}
            />
        </div>
    );
}
