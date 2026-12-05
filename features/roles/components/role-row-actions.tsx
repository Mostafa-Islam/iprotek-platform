"use client";
/**
 * File: features/roles/components/role-row-actions.tsx
 * Purpose: "⋯" menu for one role row: enable / disable, delete.
 *          System (locked) roles have no menu.
 */
import { useState, useTransition } from "react";
import { ToggleLeft, ToggleRight, Trash2 } from "lucide-react";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import RowMenu from "@/components/ui/row-menu";
import { deleteRole, setRoleEnabled } from "../actions";
import type { Role } from "../types";

type RoleRowActionsProps = { role: Pick<Role, "id" | "name" | "enabled" | "locked"> & { adminCount: number } };

export default function RoleRowActions({ role }: RoleRowActionsProps) {
    const [confirm, setConfirm] = useState<"disable" | "delete" | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    // Locked = system role (Full Access) → can't be changed
    if (role.locked) return null;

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
        </>
    );
}