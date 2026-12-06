"use client";
/**
 * File: features/locations/components/unit-row-actions.tsx
 * Purpose: "⋯" menu for one unit row: edit (number, type, area) and delete.
 *          The API refuses to delete an occupied unit and the message is shown here.
 */
import { useState, useTransition } from "react";
import { DoorOpen, Pencil, Trash2 } from "lucide-react";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Modal from "@/components/ui/modal";
import RowMenu from "@/components/ui/row-menu";
import { deleteUnit } from "../actions";
import type { Unit } from "../types";
import UnitEditForm from "./unit-edit-form";

export default function UnitRowActions({ unit }: { unit: Unit }) {
    const [confirm, setConfirm] = useState(false);  // delete confirm
    const [editing, setEditing] = useState(false);  // edit modal
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    // Delete through the Server Action; keep the popup open with the error if it fails
    const remove = () =>
        startTransition(async () => {
            const result = await deleteUnit(unit.id);
            if (!result.ok) return setError(result.error);
            setConfirm(false);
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
                            setConfirm(true);
                        },
                    },
                ]}
            />

            {/* ---------- Edit modal (form mounts only while open → starts from the latest data) ---------- */}
            <Modal open={editing} onClose={() => setEditing(false)} className="max-w-xl" icon={DoorOpen} title="Edit Unit" description={`${unit.buildingName} • ${unit.levelName}`}>
                {editing && <UnitEditForm unit={unit} onCancel={() => setEditing(false)} onSaved={() => setEditing(false)} />}
            </Modal>

            {/* ---------- Delete confirm ---------- */}
            <ConfirmDialog
                open={confirm}
                title={unit.category === "area" ? "Delete area" : "Delete unit"}
                message={
                    <>
                        Delete <span className="font-semibold text-ink">{unit.name}</span> from {unit.levelName}, {unit.buildingName}? This can&apos;t be undone.
                    </>
                }
                confirmLabel="Delete"
                pending={pending}
                error={error}
                onConfirm={remove}
                onClose={() => setConfirm(false)}
            />
        </>
    );
}
