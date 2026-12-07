"use client";
/**
 * File: features/maintenance/parts/components/part-row-actions.tsx
 * Purpose: "⋯" menu for one part row (or the detail header): edit, receive / adjust / transfer stock,
 *          activate / deactivate, delete. Items follow the user's permissions (spare-parts.edit / .delete);
 *          the API checks the rules (a part with stock movements can't be deleted) and its message is shown.
 */
import { useState, useTransition } from "react";
import { Package, Pencil, Power, PowerOff, Trash2 } from "lucide-react";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Modal from "@/components/ui/modal";
import RowMenu from "@/components/ui/row-menu";
import { deletePart, setPartStatus } from "../actions";
import type { Part, PartFormOptions, PartPermissions } from "../types";
import PartForm from "./part-form";
import { STOCK_ACTION_ICON, useStockDialog } from "./stock-buttons";

type PartRowActionsProps = { part: Part; options: PartFormOptions; can: PartPermissions; stock?: boolean };

export default function PartRowActions({ part, options, can, stock = true }: PartRowActionsProps) {
    const [editing, setEditing] = useState(false);
    const [confirm, setConfirm] = useState<"deactivate" | "delete" | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();
    const stockDialog = useStockDialog(part, options);

    const ask = (kind: "deactivate" | "delete") => {
        setError(null);
        setConfirm(kind);
    };

    // Runs a Server Action inside a transition; shows the API error if it fails
    const run = (action: () => Promise<{ ok: true } | { ok: false; error: string }>) =>
        startTransition(async () => {
            const result = await action();
            if (!result.ok) return setError(result.error);
            setConfirm(null);
        });

    // Receive only for active parts (the API refuses inactive ones)
    const stockHidden = !can.edit || !stock;

    return (
        <>
            <RowMenu
                items={[
                    { label: "Edit", icon: Pencil, onSelect: () => setEditing(true), hidden: !can.edit },
                    { label: "Receive stock", icon: STOCK_ACTION_ICON.receive, onSelect: () => stockDialog.open("receive"), hidden: stockHidden || part.status !== "ACTIVE" },
                    { label: "Adjust stock", icon: STOCK_ACTION_ICON.adjust, onSelect: () => stockDialog.open("adjust"), hidden: stockHidden },
                    { label: "Transfer stock", icon: STOCK_ACTION_ICON.transfer, onSelect: () => stockDialog.open("transfer"), hidden: stockHidden || part.onHand <= 0 },
                    { label: "Activate", icon: Power, onSelect: () => run(() => setPartStatus(part.id, "ACTIVE")), hidden: !can.edit || part.status === "ACTIVE" },
                    { label: "Deactivate", icon: PowerOff, onSelect: () => ask("deactivate"), hidden: !can.edit || part.status === "INACTIVE" },
                    { label: "Delete", icon: Trash2, onSelect: () => ask("delete"), danger: true, hidden: !can.delete },
                ]}
            />
            {stockDialog.dialog}

            {error && !confirm && (
                <p role="alert" className="fixed end-6 bottom-6 z-50 rounded-control border border-danger-line bg-danger-soft px-4 py-3 text-small font-medium text-danger-ink shadow-pop">
                    {error}
                    <button type="button" onClick={() => setError(null)} className="ms-3 underline">Close</button>
                </p>
            )}

            <ConfirmDialog
                open={confirm === "deactivate"}
                title="Deactivate part"
                message={
                    <>
                        Deactivate <span className="font-semibold text-ink">{part.name}</span> ({part.partCode})? It can&apos;t be received or issued any more. The stock and its
                        history stay.
                    </>
                }
                confirmLabel="Deactivate"
                pending={pending}
                error={error}
                onConfirm={() => run(() => setPartStatus(part.id, "INACTIVE"))}
                onClose={() => setConfirm(null)}
            />

            <ConfirmDialog
                open={confirm === "delete"}
                title="Delete part"
                message={
                    <>
                        Delete <span className="font-semibold text-ink">{part.name}</span> ({part.partCode})? A part that ever had stock can&apos;t be deleted — deactivate it
                        instead.
                    </>
                }
                confirmLabel="Delete"
                pending={pending}
                error={error}
                onConfirm={() => run(() => deletePart(part.id))}
                onClose={() => setConfirm(null)}
            />

            <Modal open={editing} onClose={() => setEditing(false)} className="max-w-4xl" icon={Package} title="Edit Part" description={part.partCode}>
                {editing && <PartForm options={options} part={part} onCancel={() => setEditing(false)} onSaved={() => setEditing(false)} />}
            </Modal>
        </>
    );
}
