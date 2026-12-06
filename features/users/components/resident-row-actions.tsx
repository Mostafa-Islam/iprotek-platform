"use client";
/**
 * File: features/users/components/resident-row-actions.tsx
 * Purpose: "⋯" menu for one resident row: edit, activate / deactivate, delete.
 *          The API checks the unit rules (e.g. an owner with members can't leave) and
 *          keeps the unit's occupancy in sync; its message is shown here.
 */
import { useState, useTransition } from "react";
import { Pencil, Trash2, UserCheck, UserPen, UserX } from "lucide-react";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Modal from "@/components/ui/modal";
import RowMenu from "@/components/ui/row-menu";
import { deleteResident, setResidentStatus } from "../actions";
import { RESIDENT_TYPE_INFO, type Resident } from "../types";
import ResidentForm, { type LocationLists } from "./resident-form";

type ResidentRowActionsProps = LocationLists & { resident: Resident };

export default function ResidentRowActions({ resident, buildings, levels, units }: ResidentRowActionsProps) {
    const [editing, setEditing] = useState(false);
    // Which confirm popup is open (deactivate / delete), null = none
    const [confirm, setConfirm] = useState<"deactivate" | "delete" | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    // Open a confirm popup with no old error
    const ask = (kind: "deactivate" | "delete") => {
        setError(null);
        setConfirm(kind);
    };

    // Runs a Server Action inside a transition (pending = spinner); shows the API error if it fails
    const run = (action: () => Promise<{ ok: true } | { ok: false; error: string }>) =>
        startTransition(async () => {
            const result = await action();
            if (!result.ok) return setError(result.error);
            setConfirm(null);
        });

    const typeLabel = RESIDENT_TYPE_INFO[resident.type].label;

    return (
        <>
            <RowMenu
                items={[
                    { label: "Edit", icon: Pencil, onSelect: () => setEditing(true) },
                    // Pending (invited) or inactive → can be made active by hand
                    { label: "Activate", icon: UserCheck, onSelect: () => run(() => setResidentStatus(resident.id, "ACTIVE")), hidden: resident.status === "active" },
                    { label: "Deactivate", icon: UserX, onSelect: () => ask("deactivate"), hidden: resident.status === "inactive" },
                    { label: "Delete", icon: Trash2, onSelect: () => ask("delete"), danger: true },
                ]}
            />

            {/* Error from an action without a popup (activate) */}
            {error && !confirm && (
                <p role="alert" className="fixed end-6 bottom-6 z-50 rounded-control border border-danger-line bg-danger-soft px-4 py-3 text-small font-medium text-danger-ink shadow-pop">
                    {error}
                    <button type="button" onClick={() => setError(null)} className="ms-3 underline">Close</button>
                </p>
            )}

            <ConfirmDialog
                open={confirm === "deactivate"}
                title="Deactivate user"
                message={
                    <>
                        Mark <span className="font-semibold text-ink">{resident.name}</span> ({typeLabel}) as moved out of {resident.unitNumber}? The unit becomes vacant if
                        nobody else is active there.
                    </>
                }
                confirmLabel="Deactivate"
                pending={pending}
                error={error}
                onConfirm={() => run(() => setResidentStatus(resident.id, "INACTIVE"))}
                onClose={() => setConfirm(null)}
            />

            <ConfirmDialog
                open={confirm === "delete"}
                title="Delete user"
                message={
                    <>
                        Delete <span className="font-semibold text-ink">{resident.name}</span> ({typeLabel}, {resident.unitNumber})? This can&apos;t be undone.
                    </>
                }
                confirmLabel="Delete"
                pending={pending}
                error={error}
                onConfirm={() => run(() => deleteResident(resident.id))}
                onClose={() => setConfirm(null)}
            />

            {/* Edit: the same form as Add, filled with this resident (type locked) — mounts only while open */}
            <Modal open={editing} onClose={() => setEditing(false)} className="max-w-5xl" icon={UserPen} title="Edit User" description={`${typeLabel} • ${resident.unitNumber}`}>
                {editing && (
                    <ResidentForm
                        buildings={buildings}
                        levels={levels}
                        units={units}
                        resident={resident}
                        onCancel={() => setEditing(false)}
                        onSaved={() => setEditing(false)}
                    />
                )}
            </Modal>
        </>
    );
}
