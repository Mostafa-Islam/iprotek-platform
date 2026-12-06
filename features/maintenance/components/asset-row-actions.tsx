"use client";
/**
 * File: features/maintenance/components/asset-row-actions.tsx
 * Purpose: "⋯" menu for one asset row: edit, delete. Status is changed in the Edit form
 *          (Step 21: work orders will set Under Maintenance automatically).
 */
import { useState, useTransition } from "react";
import { Boxes, Pencil, Trash2 } from "lucide-react";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Modal from "@/components/ui/modal";
import RowMenu from "@/components/ui/row-menu";
import { deleteAsset } from "../actions";
import type { Asset } from "../types";
import AssetForm, { type AssetFormLists } from "./asset-form";

type AssetRowActionsProps = AssetFormLists & { asset: Asset };

export default function AssetRowActions({ asset, ...lists }: AssetRowActionsProps) {
    const [editing, setEditing] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    // Runs the delete inside a transition (pending = spinner); shows the API error if it fails
    const remove = () =>
        startTransition(async () => {
            const result = await deleteAsset(asset.id);
            if (!result.ok) return setError(result.error);
            setConfirmDelete(false);
        });

    return (
        <>
            <RowMenu
                items={[
                    { label: "Edit", icon: Pencil, onSelect: () => setEditing(true) },
                    {
                        label: "Delete",
                        icon: Trash2,
                        onSelect: () => {
                            setError(null);
                            setConfirmDelete(true);
                        },
                        danger: true,
                    },
                ]}
            />

            <ConfirmDialog
                open={confirmDelete}
                title="Delete asset"
                message={
                    <>
                        Delete <span className="font-semibold text-ink">{asset.name}</span> ({asset.assetCode})? This can&apos;t be undone. To keep its history, set the
                        status to Disposed instead.
                    </>
                }
                confirmLabel="Delete"
                pending={pending}
                error={error}
                onConfirm={remove}
                onClose={() => setConfirmDelete(false)}
            />

            {/* Edit: the same form as Add, filled with this asset — mounts only while open */}
            <Modal open={editing} onClose={() => setEditing(false)} className="max-w-4xl" icon={Boxes} title="Edit Asset" description={`${asset.assetCode} • ${asset.name}`}>
                {editing && <AssetForm {...lists} asset={asset} onCancel={() => setEditing(false)} onSaved={() => setEditing(false)} />}
            </Modal>
        </>
    );
}
