"use client";
/**
 * File: features/staff/components/staff-row-actions.tsx
 * Purpose: "⋯" menu for one staff row: edit, activate / deactivate, delete.
 *          The API checks the rules; its message is shown here.
 */
import { useState, useTransition } from "react";
import { HardHat, Pencil, Trash2, UserCheck, UserX } from "lucide-react";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Modal from "@/components/ui/modal";
import RowMenu from "@/components/ui/row-menu";
import type { Building } from "@/features/locations/types";
import { deleteStaff, setStaffStatus } from "../actions";
import type { Staff } from "../types";
import StaffForm from "./staff-form";

type StaffRowActionsProps = { staff: Staff; buildings: Building[] };

export default function StaffRowActions({ staff, buildings }: StaffRowActionsProps) {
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

    return (
        <>
            <RowMenu
                items={[
                    { label: "Edit", icon: Pencil, onSelect: () => setEditing(true) },
                    { label: "Activate", icon: UserCheck, onSelect: () => run(() => setStaffStatus(staff.id, "ACTIVE")), hidden: staff.status === "active" },
                    { label: "Deactivate", icon: UserX, onSelect: () => ask("deactivate"), hidden: staff.status === "inactive" },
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
                title="Deactivate staff"
                message={
                    <>
                        Deactivate <span className="font-semibold text-ink">{staff.name}</span> ({staff.employeeId})? They will no longer be offered for new work.
                    </>
                }
                confirmLabel="Deactivate"
                pending={pending}
                error={error}
                onConfirm={() => run(() => setStaffStatus(staff.id, "INACTIVE"))}
                onClose={() => setConfirm(null)}
            />

            <ConfirmDialog
                open={confirm === "delete"}
                title="Delete staff"
                message={
                    <>
                        Delete <span className="font-semibold text-ink">{staff.name}</span> ({staff.employeeId})? This can&apos;t be undone.
                    </>
                }
                confirmLabel="Delete"
                pending={pending}
                error={error}
                onConfirm={() => run(() => deleteStaff(staff.id))}
                onClose={() => setConfirm(null)}
            />

            {/* Edit: the same form as Add, filled with this staff member — mounts only while open */}
            <Modal open={editing} onClose={() => setEditing(false)} className="max-w-3xl" icon={HardHat} title="Edit Staff" description={`${staff.employeeId} • ${staff.jobTitle}`}>
                {editing && <StaffForm buildings={buildings} staff={staff} onCancel={() => setEditing(false)} onSaved={() => setEditing(false)} />}
            </Modal>
        </>
    );
}
