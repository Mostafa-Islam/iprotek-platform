"use client";
/**
 * File: features/admins/components/admin-row-actions.tsx
 * Purpose: "⋯" menu for one admin row: edit, resend activation link, activate / deactivate, delete.
 *          The API checks permissions and rules (e.g. you can't delete yourself).
 */
import { useState, useTransition } from "react";
import { Link2, Pencil, Trash2, UserCheck, UserCog, UserX } from "lucide-react";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Modal from "@/components/ui/modal";
import RowMenu from "@/components/ui/row-menu";
import type { Building } from "@/features/locations/types";
import type { Role } from "@/features/roles/types";
import { deleteAdmin, resendActivation, setAdminStatus } from "../actions";
import type { Admin } from "../types";
import ActivationLinkModal, { type ActivationLink } from "@/features/auth/components/activation-link-modal";
import AdminForm from "./admin-form";

type AdminRowActionsProps = {
    admin: Admin;
    roles: Role[];          // for the Edit form (role dropdown)
    buildings: Building[];  // for the Edit form (building access)
};

export default function AdminRowActions({ admin, roles, buildings }: AdminRowActionsProps) {
    const [editing, setEditing] = useState(false);
    // Which confirm popup is open (deactivate / delete), null = none
    const [confirm, setConfirm] = useState<"deactivate" | "delete" | null>(null);
    const [link, setLink] = useState<ActivationLink | null>(null);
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

    // Resend: get a new link, then show it in the link popup
    const resend = () =>
        startTransition(async () => {
            const result = await resendActivation(admin.id);
            if (!result.ok) return setError(result.error);
            setLink({ name: admin.name, email: admin.email, url: result.data.activationUrl });
        });

    return (
        <>
            <RowMenu
                items={[
                    { label: "Edit", icon: Pencil, onSelect: () => setEditing(true) },
                    { label: "Resend activation link", icon: Link2, onSelect: resend, hidden: admin.status !== "pending" },
                    { label: "Activate", icon: UserCheck, onSelect: () => run(() => setAdminStatus(admin.id, "ACTIVE")), hidden: admin.status !== "inactive" },
                    { label: "Deactivate", icon: UserX, onSelect: () => ask("deactivate"), hidden: admin.status !== "active" },
                    { label: "Delete", icon: Trash2, onSelect: () => ask("delete"), danger: true },
                ]}
            />

            {/* Error from an action without a popup (resend / activate) */}
            {error && !confirm && (
                <p role="alert" className="fixed end-6 bottom-6 z-50 rounded-control border border-danger-line bg-danger-soft px-4 py-3 text-small font-medium text-danger-ink shadow-pop">
                    {error}
                    <button type="button" onClick={() => setError(null)} className="ms-3 underline">Close</button>
                </p>
            )}

            <ConfirmDialog
                open={confirm === "deactivate"}
                title="Deactivate admin"
                message={<><span className="font-semibold text-ink">{admin.name}</span> won&apos;t be able to log in until you activate them again.</>}
                confirmLabel="Deactivate"
                pending={pending}
                error={error}
                onConfirm={() => run(() => setAdminStatus(admin.id, "INACTIVE"))}
                onClose={() => setConfirm(null)}
            />

            <ConfirmDialog
                open={confirm === "delete"}
                title="Delete admin"
                message={<>Delete <span className="font-semibold text-ink">{admin.name}</span> ({admin.email})? This can&apos;t be undone.</>}
                confirmLabel="Delete"
                pending={pending}
                error={error}
                onConfirm={() => run(() => deleteAdmin(admin.id))}
                onClose={() => setConfirm(null)}
            />

            <ActivationLinkModal link={link} title="New activation link" onClose={() => setLink(null)} />

            {/* Edit: the same form as Add, filled with this admin's values */}
            <Modal open={editing} onClose={() => setEditing(false)} className="max-w-3xl" icon={UserCog} title="Edit Admin" description={admin.email}>
                <AdminForm roles={roles} buildings={buildings} admin={admin} onCancel={() => setEditing(false)} onSaved={() => setEditing(false)} />
            </Modal>
        </>
    );
}