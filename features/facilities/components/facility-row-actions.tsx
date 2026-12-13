"use client";
/**
 * File: features/facilities/components/facility-row-actions.tsx
 * Purpose: "⋯" menu for one facility: open, edit (the shared form), activate / deactivate (inactive = no new bookings),
 *          bookings (the list filtered by the facility), delete (only without bookings — the API answers 409 otherwise).
 *          Used on the list rows and in the facility page header.
 */
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarCheck2, Dumbbell, Eye, Pencil, Power, PowerOff, Trash2 } from "lucide-react";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Modal from "@/components/ui/modal";
import RowMenu from "@/components/ui/row-menu";
import { deleteFacility, updateFacility } from "../actions";
import { toFacilityFormValues, toFacilityPayload } from "../payload";
import type { Facility, FacilityFormOptions, FacilityPermissions } from "../types";
import FacilityForm from "./facility-form";

type FacilityRowActionsProps = {
    facility: Facility;
    options?: FacilityFormOptions; // Edit form lists (only for users who may edit)
    can: FacilityPermissions;
    afterDelete?: string; // the facility page → back to the list
};

export default function FacilityRowActions({ facility, options, can, afterDelete }: FacilityRowActionsProps) {
    const router = useRouter();
    const [dialog, setDialog] = useState<"edit" | "delete" | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();
    const active = facility.status === "ACTIVE";

    // Runs a Server Action inside a transition; shows the API error if it fails
    const run = (action: () => Promise<{ ok: true } | { ok: false; error: string }>, then?: () => void) =>
        startTransition(async () => {
            const result = await action();
            if (!result.ok) return setError(result.error);
            setDialog(null);
            then?.();
        });

    // Activate / deactivate = the same edit with the other status (the API checks the whole facility again)
    const toggle = () => run(() => updateFacility(facility.id, toFacilityPayload({ ...toFacilityFormValues(facility), status: active ? "INACTIVE" : "ACTIVE" })));

    return (
        <>
            <RowMenu
                items={[
                    { label: "Open", icon: Eye, onSelect: () => router.push(`/facilities/${facility.id}`), hidden: !!afterDelete },
                    { label: "Edit", icon: Pencil, onSelect: () => (setError(null), setDialog("edit")), hidden: !can.edit || !options },
                    { label: "Bookings", icon: CalendarCheck2, onSelect: () => router.push(`/bookings?facilityId=${facility.id}`) },
                    { label: "Deactivate (no new bookings)", icon: PowerOff, onSelect: toggle, hidden: !can.edit || !active },
                    { label: "Activate", icon: Power, onSelect: toggle, hidden: !can.edit || active },
                    { label: "Delete", icon: Trash2, onSelect: () => (setError(null), setDialog("delete")), danger: true, hidden: !can.delete },
                ]}
            />

            {/* Error from an action without a popup (activate / deactivate) */}
            {error && !dialog && (
                <p role="alert" className="fixed end-6 bottom-6 z-50 rounded-control border border-danger-line bg-danger-soft px-4 py-3 text-small font-medium text-danger-ink shadow-pop">
                    {error}
                    <button type="button" onClick={() => setError(null)} className="ms-3 underline">
                        Close
                    </button>
                </p>
            )}
            {pending && !dialog && <span className="sr-only">Saving…</span>}

            <ConfirmDialog
                open={dialog === "delete"}
                title="Delete facility"
                message={
                    <>
                        Delete <span className="font-semibold text-ink">{facility.name}</span> ({facility.code})? Its photos and closures go with it. A facility with bookings can&apos;t be
                        deleted — deactivate it instead.
                    </>
                }
                confirmLabel="Delete"
                pending={pending}
                error={error}
                onConfirm={() => run(() => deleteFacility(facility.id), () => afterDelete && router.push(afterDelete))}
                onClose={() => setDialog(null)}
            />

            {/* Edit: the same form as Add — mounts only while open */}
            {options && (
                <Modal open={dialog === "edit"} onClose={() => setDialog(null)} className="max-w-3xl" icon={Dumbbell} title="Edit Facility" description={facility.code}>
                    {dialog === "edit" && <FacilityForm options={options} facility={facility} onCancel={() => setDialog(null)} onSaved={() => setDialog(null)} />}
                </Modal>
            )}
        </>
    );
}
