"use client";
/**
 * File: features/locations/components/building-row-actions.tsx
 * Purpose: "⋯" menu for one building row: edit (name, type, status, address)
 *          and delete (with its levels and units).
 */
import { useState, useTransition } from "react";
import { Building2, Pencil, Trash2 } from "lucide-react";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Modal from "@/components/ui/modal";
import RowMenu from "@/components/ui/row-menu";
import { deleteBuilding } from "../actions";
import type { Building } from "../types";
import EditBuildingForm from "./edit-building-form";

type BuildingRowActionsProps = { building: Building }; // full row: the Edit form is filled from it

export default function BuildingRowActions({ building }: BuildingRowActionsProps) {
    const [open, setOpen] = useState(false);         // delete confirm
    const [editing, setEditing] = useState(false);   // edit modal
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    // Delete through the Server Action; keep the popup open with the error if it fails
    const remove = () =>
        startTransition(async () => {
            const result = await deleteBuilding(building.id);
            if (!result.ok) return setError(result.error);
            setOpen(false);
        });

    return (
        <>
            <RowMenu
                items={[
                    { label: "Edit", icon: Pencil, onSelect: () => setEditing(true) },
                    {
                        label: "Delete",
                        icon: Trash2,
                        danger: true,
                        onSelect: () => {
                            setError(null);
                            setOpen(true);
                        },
                    },
                ]}
            />

            {/* ---------- Edit modal (form mounts only while open → starts from the latest data) ---------- */}
            <Modal open={editing} onClose={() => setEditing(false)} className="max-w-5xl" icon={Building2} title="Edit Building" description={`${building.code} • code, levels and units can't be changed here`}>
                {editing && <EditBuildingForm building={building} onCancel={() => setEditing(false)} onSaved={() => setEditing(false)} />}
            </Modal>

            <ConfirmDialog
                open={open}
                title="Delete building"
                message={
                    <>
                        Delete <span className="font-semibold text-ink">{building.name}</span> with its {building.levels} levels and all units? This can&apos;t be undone.
                    </>
                }
                confirmLabel="Delete building"
                pending={pending}
                error={error}
                onConfirm={remove}
                onClose={() => setOpen(false)}
            />
        </>
    );
}
