"use client";
/**
 * File: features/maintenance/components/edit-asset-button.tsx
 * Purpose: "Edit" button in the asset detail header — opens the shared Add / Edit Asset form.
 */
import { useState } from "react";
import { Boxes, Pencil } from "lucide-react";
import Modal from "@/components/ui/modal";
import type { Asset } from "../types";
import AssetForm, { type AssetFormLists } from "./asset-form";

type EditAssetButtonProps = AssetFormLists & { asset: Asset };

export default function EditAssetButton({ asset, ...lists }: EditAssetButtonProps) {
    const [open, setOpen] = useState(false);

    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(true)}
                className="inline-flex h-10 items-center gap-2 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg"
            >
                <Pencil className="size-4" />
                Edit
            </button>

            {/* Mounts only while open → always starts from the saved values */}
            <Modal open={open} onClose={() => setOpen(false)} className="max-w-4xl" icon={Boxes} title="Edit Asset" description={`${asset.assetCode} • ${asset.name}`}>
                {open && <AssetForm {...lists} asset={asset} onCancel={() => setOpen(false)} onSaved={() => setOpen(false)} />}
            </Modal>
        </>
    );
}
