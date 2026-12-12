"use client";
/**
 * File: features/users/components/resident-row-actions.tsx
 * Purpose: "⋯" menu for one resident row: edit, give / remove portal access (login with the Requester
 *          role, to send work requests), resend activation link, activate / deactivate, delete.
 *          The API checks the unit rules (e.g. an owner with members can't leave) and keeps the unit's
 *          occupancy in sync; deactivating or deleting a resident also locks their login.
 *          deletedHref (resident detail page): where to go after a delete (the page itself would answer 404).
 */
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Link2, Pencil, Trash2, UserCheck, UserPen, UserX } from "lucide-react";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Modal from "@/components/ui/modal";
import { inputClass } from "@/components/ui/form/field";
import RowMenu from "@/components/ui/row-menu";
import ActivationLinkModal, { type ActivationLink } from "@/features/auth/components/activation-link-modal";
import PortalAccessForm from "@/features/auth/components/portal-access-form";
import type { PortalRoleOption } from "@/features/auth/portal";
import { deleteResident, grantResidentPortalAccess, removeResidentPortalAccess, resendResidentPortalLink, setResidentStatus } from "../actions";
import { RESIDENT_TYPE_INFO, type Resident } from "../types";
import { cn } from "@/lib/utils";
import ResidentForm, { type LocationLists } from "./resident-form";

type ResidentRowActionsProps = LocationLists & {
    resident: Resident;
    roles?: PortalRoleOption[]; // given → portal access items (the user may create logins)
    deletedHref?: string; // detail page: go here after a delete
};

export default function ResidentRowActions({ resident, buildings, levels, units, roles, deletedHref }: ResidentRowActionsProps) {
    const router = useRouter();
    const [editing, setEditing] = useState(false);
    const [granting, setGranting] = useState(false);
    const [link, setLink] = useState<ActivationLink | null>(null);
    // Which confirm popup is open, null = none
    const [confirm, setConfirm] = useState<"deactivate" | "delete" | "remove-portal" | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [moveOutDate, setMoveOutDate] = useState(""); // deactivate: the day they left ("" = today)
    const [pending, startTransition] = useTransition();

    // Open a confirm popup with no old error
    const ask = (kind: "deactivate" | "delete" | "remove-portal") => {
        setError(null);
        setMoveOutDate("");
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
            const result = await resendResidentPortalLink(resident.id);
            if (!result.ok) return setError(result.error);
            setLink({ name: resident.name, email: resident.email ?? "", url: result.data.activationUrl });
        });

    const typeLabel = RESIDENT_TYPE_INFO[resident.type].label;
    const hasLogin = resident.portal === "active" || resident.portal === "pending";

    return (
        <>
            <RowMenu
                items={[
                    { label: "Edit", icon: Pencil, onSelect: () => setEditing(true) },
                    { label: "Give portal access", icon: KeyRound, onSelect: () => setGranting(true), hidden: !roles || hasLogin || resident.status !== "active" },
                    { label: "Resend activation link", icon: Link2, onSelect: resend, hidden: !roles || resident.portal !== "pending" },
                    { label: "Remove portal access", icon: UserX, onSelect: () => ask("remove-portal"), hidden: !roles || !hasLogin },
                    // Pending (invited) or inactive → can be made active by hand
                    { label: "Activate", icon: UserCheck, onSelect: () => run(() => setResidentStatus(resident.id, "ACTIVE")), hidden: resident.status === "active" },
                    { label: "Deactivate", icon: UserX, onSelect: () => ask("deactivate"), hidden: resident.status === "inactive" },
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
                title="Deactivate user"
                message={
                    <>
                        <p>
                            Mark <span className="font-semibold text-ink">{resident.name}</span> ({typeLabel}) as moved out of {resident.unitNumber}? The unit becomes vacant
                            if nobody else is active there{hasLogin && ", and their portal login is locked"}.
                        </p>
                        {/* The day they left → the unit history (Step 31) */}
                        <label className="mt-3 flex flex-col gap-1 text-caption text-ink-3">
                            Move-out date (empty = today)
                            <input
                                type="date"
                                value={moveOutDate}
                                min={resident.moveInDate}
                                onChange={(e) => setMoveOutDate(e.target.value)}
                                className={cn(inputClass, "h-10")}
                            />
                        </label>
                    </>
                }
                confirmLabel="Deactivate"
                pending={pending}
                error={error}
                onConfirm={() => run(() => setResidentStatus(resident.id, "INACTIVE", moveOutDate || undefined))}
                onClose={() => setConfirm(null)}
            />

            <ConfirmDialog
                open={confirm === "remove-portal"}
                title="Remove portal access"
                message={
                    <>
                        <span className="font-semibold text-ink">{resident.name}</span> won&apos;t be able to log in any more. The login is kept (inactive) so their name stays on
                        their requests; you can give access again later.
                    </>
                }
                confirmLabel="Remove access"
                pending={pending}
                error={error}
                onConfirm={() => run(() => removeResidentPortalAccess(resident.id))}
                onClose={() => setConfirm(null)}
            />

            <ConfirmDialog
                open={confirm === "delete"}
                title="Delete user"
                message={
                    <>
                        Delete <span className="font-semibold text-ink">{resident.name}</span> ({typeLabel}, {resident.unitNumber})? This can&apos;t be undone.
                        {hasLogin && " Their portal login becomes inactive."}
                    </>
                }
                confirmLabel="Delete"
                pending={pending}
                error={error}
                onConfirm={() =>
                    run(async () => {
                        const result = await deleteResident(resident.id);
                        if (result.ok && deletedHref) router.replace(deletedHref);
                        return result;
                    })
                }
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

            {/* Give portal access: choose the role (Requester), then show the activation link */}
            {roles && (
                <Modal open={granting} onClose={() => setGranting(false)} className="max-w-xl" icon={KeyRound} title="Give Portal Access" description={`${resident.name} • ${resident.unitNumber}`}>
                    {granting && (
                        <PortalAccessForm
                            person={{ name: resident.name, email: resident.email, label: "resident" }}
                            roles={roles}
                            defaultRole="Requester"
                            roleHint="Requester = sends work requests and sees only their own"
                            grant={(roleId) => grantResidentPortalAccess(resident.id, roleId)}
                            onCancel={() => setGranting(false)}
                            onDone={(url) => {
                                setGranting(false);
                                if (url) setLink({ name: resident.name, email: resident.email ?? "", url });
                            }}
                        />
                    )}
                </Modal>
            )}

            <ActivationLinkModal link={link} title="Portal access link" onClose={() => setLink(null)} />
        </>
    );
}
