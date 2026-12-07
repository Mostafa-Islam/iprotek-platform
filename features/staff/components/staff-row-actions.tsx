"use client";
/**
 * File: features/staff/components/staff-row-actions.tsx
 * Purpose: "⋯" menu for one staff row: edit, work orders (link, Maintenance module only),
 *          give / remove portal access, resend activation link, activate / deactivate, delete.
 *          The API checks the rules (e.g. staff with work orders can't be deleted); its message is shown here.
 */
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { HardHat, KeyRound, Link2, Pencil, Trash2, UserCheck, UserX, Wrench } from "lucide-react";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Modal from "@/components/ui/modal";
import RowMenu from "@/components/ui/row-menu";
import ActivationLinkModal, { type ActivationLink } from "@/features/auth/components/activation-link-modal";
import type { Building } from "@/features/locations/types";
import { deleteStaff, grantPortalAccess, removePortalAccess, resendPortalLink, setStaffStatus } from "../actions";
import PortalAccessForm from "@/features/auth/components/portal-access-form";
import type { PortalRoleOption } from "@/features/auth/portal";
import type { Staff } from "../types";
import StaffForm from "./staff-form";

type StaffRowActionsProps = {
    staff: Staff;
    buildings: Building[];
    roles?: PortalRoleOption[]; // given → portal access items (user may create logins)
    showWorkOrders?: boolean;   // Maintenance module + work-orders.view → "Work orders" link
};

export default function StaffRowActions({ staff, buildings, roles, showWorkOrders = false }: StaffRowActionsProps) {
    const router = useRouter();
    const [editing, setEditing] = useState(false);
    const [granting, setGranting] = useState(false);
    const [link, setLink] = useState<ActivationLink | null>(null);
    // Which confirm popup is open, null = none
    const [confirm, setConfirm] = useState<"deactivate" | "delete" | "remove-portal" | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    // Open a confirm popup with no old error
    const ask = (kind: "deactivate" | "delete" | "remove-portal") => {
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

    // New activation link → shown in the link modal
    const resend = () =>
        startTransition(async () => {
            const result = await resendPortalLink(staff.id);
            if (!result.ok) return setError(result.error);
            setLink({ name: staff.name, email: staff.email ?? "", url: result.data.activationUrl });
        });

    const hasLogin = staff.portal === "active" || staff.portal === "pending";

    return (
        <>
            <RowMenu
                items={[
                    { label: "Edit", icon: Pencil, onSelect: () => setEditing(true) },
                    // Plain link to the module page (core doesn't import Maintenance code)
                    { label: "Work orders", icon: Wrench, onSelect: () => router.push(`/work-orders?assignee=${staff.id}`), hidden: !showWorkOrders },
                    { label: "Give portal access", icon: KeyRound, onSelect: () => setGranting(true), hidden: !roles || hasLogin },
                    { label: "Resend activation link", icon: Link2, onSelect: resend, hidden: !roles || staff.portal !== "pending" },
                    { label: "Remove portal access", icon: UserX, onSelect: () => ask("remove-portal"), hidden: !roles || !hasLogin },
                    { label: "Activate", icon: UserCheck, onSelect: () => run(() => setStaffStatus(staff.id, "ACTIVE")), hidden: staff.status === "active" },
                    { label: "Deactivate", icon: UserX, onSelect: () => ask("deactivate"), hidden: staff.status === "inactive" },
                    { label: "Delete", icon: Trash2, onSelect: () => ask("delete"), danger: true },
                ]}
            />

            {/* Error from an action without a popup (activate, resend) */}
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
                        Deactivate <span className="font-semibold text-ink">{staff.name}</span> ({staff.employeeId})? They will no longer be offered for new work
                        {hasLogin && " and their portal login is locked"}.
                    </>
                }
                confirmLabel="Deactivate"
                pending={pending}
                error={error}
                onConfirm={() => run(() => setStaffStatus(staff.id, "INACTIVE"))}
                onClose={() => setConfirm(null)}
            />

            <ConfirmDialog
                open={confirm === "remove-portal"}
                title="Remove portal access"
                message={
                    <>
                        <span className="font-semibold text-ink">{staff.name}</span> won&apos;t be able to log in any more. The login is kept (inactive) so their name stays on
                        work orders; you can give access again later.
                    </>
                }
                confirmLabel="Remove access"
                pending={pending}
                error={error}
                onConfirm={() => run(() => removePortalAccess(staff.id))}
                onClose={() => setConfirm(null)}
            />

            <ConfirmDialog
                open={confirm === "delete"}
                title="Delete staff"
                message={
                    <>
                        Delete <span className="font-semibold text-ink">{staff.name}</span> ({staff.employeeId})? This can&apos;t be undone. Staff with work orders can&apos;t be
                        deleted — deactivate them instead.{hasLogin && " Their portal login becomes inactive."}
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

            {/* Give portal access: choose the role, then show the activation link */}
            {roles && (
                <Modal open={granting} onClose={() => setGranting(false)} className="max-w-xl" icon={KeyRound} title="Give Portal Access" description={`${staff.name} • ${staff.employeeId}`}>
                    {granting && (
                        <PortalAccessForm
                            person={{ name: staff.name, email: staff.email, label: "staff member" }}
                            roles={roles}
                            defaultRole="Technician"
                            roleHint="Technician = sees and updates only the work orders assigned to them"
                            grant={(roleId) => grantPortalAccess(staff.id, roleId)}
                            onCancel={() => setGranting(false)}
                            onDone={(url) => {
                                setGranting(false);
                                if (url) setLink({ name: staff.name, email: staff.email ?? "", url });
                            }}
                        />
                    )}
                </Modal>
            )}

            <ActivationLinkModal link={link} title="Portal access link" onClose={() => setLink(null)} />
        </>
    );
}
