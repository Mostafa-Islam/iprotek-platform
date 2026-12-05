"use client";
/**
 * File: features/roles/components/role-row-actions.tsx
 * Purpose: "⋯" menu for one role row: edit, enable / disable, delete.
 *          System (locked) roles have no menu.
 */
import { useState, useTransition } from "react";
import { Pencil, ShieldCheck, ToggleLeft, ToggleRight, Trash2 } from "lucide-react";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Modal from "@/components/ui/modal";
import RowMenu from "@/components/ui/row-menu";
import { mockSession } from "@/lib/mock-session";
import { deleteRole, setRoleEnabled } from "../actions";
import type { Role } from "../types";
import RoleForm from "./role-form";

type RoleRowActionsProps = { role: Role & { adminCount: number } };

export default function RoleRowActions({ role }: RoleRowActionsProps) {
    const [editing, setEditing] = useState(false);
    const [confirm, setConfirm] = useState<"disable" | "delete" | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    // Locked = system role (Full Access) → can't be changed (hooks above still run every time)
    if (role.locked) return null;

    // Open a confirm popup with no old error
    const ask = (kind: "disable" | "delete") => {
        setError(null);
        setConfirm(kind);
    };

    // Runs a Server Action; keeps the popup open with the error if it fails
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
                    { label: "Enable", icon: ToggleRight, onSelect: () => run(() => setRoleEnabled(role.id, true)), hidden: role.enabled },
                    { label: "Disable", icon: ToggleLeft, onSelect: () => ask("disable"), hidden: !role.enabled },
                    { label: "Delete", icon: Trash2, onSelect: () => ask("delete"), danger: true },
                ]}
            />

            <ConfirmDialog
                open={confirm === "disable"}
                title="Disable role"
                message={<>The {role.adminCount} admin(s) with <span className="font-semibold text-ink">{role.name}</span> will lose all permissions until the role is enabled again.</>}
                confirmLabel="Disable"
                pending={pending}
                error={error}
                onConfirm={() => run(() => setRoleEnabled(role.id, false))}
                onClose={() => setConfirm(null)}
            />

            <ConfirmDialog
                open={confirm === "delete"}
                title="Delete role"
                message={<>Delete the role <span className="font-semibold text-ink">{role.name}</span>? Roles still used by admins can&apos;t be deleted.</>}
                confirmLabel="Delete"
                pending={pending}
                error={error}
                onConfirm={() => run(() => deleteRole(role.id))}
                onClose={() => setConfirm(null)}
            />

            {/* Edit: the same 2-step form as Add, filled with this role's values.
          Modules still come from the mock plan until the Super Admin portal exists. */}
            <Modal open={editing} onClose={() => setEditing(false)} className="max-w-6xl" icon={ShieldCheck} title="Edit Role" description={role.name}>
                <RoleForm enabledModules={mockSession.company.modules} role={role} onCancel={() => setEditing(false)} onSaved={() => setEditing(false)} />
            </Modal>
        </>
    );
}