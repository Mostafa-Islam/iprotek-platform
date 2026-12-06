"use client";
/**
 * File: features/locations/components/level-row-actions.tsx
 * Purpose: "⋯" menu for one level row: edit (name) and delete (with all its units and areas).
 *          The API refuses to delete a level with occupied units and the message is shown here.
 */
import { useState, useTransition } from "react";
import { Layers, Pencil, Trash2 } from "lucide-react";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Modal from "@/components/ui/modal";
import RowMenu from "@/components/ui/row-menu";
import { deleteLevel } from "../actions";
import type { Level } from "../types";
import LevelEditForm from "./level-edit-form";

export default function LevelRowActions({ level }: { level: Level }) {
    const [confirm, setConfirm] = useState(false);  // delete confirm
    const [editing, setEditing] = useState(false);  // edit modal
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    // Units + common areas that go with the level (fallback: rentable units only)
    const count = level.totalUnits ?? level.units;

    // Delete through the Server Action; keep the popup open with the error if it fails
    const remove = () =>
        startTransition(async () => {
            const result = await deleteLevel(level.id);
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
            <Modal open={editing} onClose={() => setEditing(false)} className="max-w-lg" icon={Layers} title="Edit Level" description="Only the name can be changed">
                {editing && <LevelEditForm level={level} onCancel={() => setEditing(false)} onSaved={() => setEditing(false)} />}
            </Modal>

            {/* ---------- Delete confirm (says how many units go with it) ---------- */}
            <ConfirmDialog
                open={confirm}
                title="Delete level"
                message={
                    <>
                        Delete <span className="font-semibold text-ink">{level.name}</span> of {level.buildingName} with its{" "}
                        <span className="font-semibold text-ink">
                            {count} {count === 1 ? "unit / area" : "units and areas"}
                        </span>
                        ? This can&apos;t be undone.
                    </>
                }
                confirmLabel="Delete level"
                pending={pending}
                error={error}
                onConfirm={remove}
                onClose={() => setConfirm(false)}
            />
        </>
    );
}
