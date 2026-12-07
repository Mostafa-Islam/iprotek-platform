"use client";
/**
 * File: features/maintenance/vendors/components/vendor-row-actions.tsx
 * Purpose: "⋯" menu for one vendor row: edit, work orders (link), activate / deactivate, delete.
 *          The API checks the rules (a vendor used by parts, receipts or work orders can't be deleted);
 *          its message is shown here.
 */
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Trash2, Truck, UserCheck, UserX, Wrench } from "lucide-react";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Modal from "@/components/ui/modal";
import RowMenu from "@/components/ui/row-menu";
import { deleteVendor, setVendorStatus } from "../actions";
import type { Vendor, VendorPermissions, VendorService } from "../types";
import VendorForm from "./vendor-form";

type VendorRowActionsProps = { vendor: Vendor; services: VendorService[]; can: VendorPermissions; showWorkOrders: boolean };

export default function VendorRowActions({ vendor, services, can, showWorkOrders }: VendorRowActionsProps) {
    const router = useRouter();
    const [editing, setEditing] = useState(false);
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
                    { label: "Edit", icon: Pencil, onSelect: () => setEditing(true), hidden: !can.edit },
                    { label: "Work orders", icon: Wrench, onSelect: () => router.push(`/work-orders?vendor=${vendor.id}`), hidden: !showWorkOrders },
                    { label: "Activate", icon: UserCheck, onSelect: () => run(() => setVendorStatus(vendor.id, "ACTIVE")), hidden: !can.edit || vendor.status === "ACTIVE" },
                    { label: "Deactivate", icon: UserX, onSelect: () => ask("deactivate"), hidden: !can.edit || vendor.status === "INACTIVE" },
                    { label: "Delete", icon: Trash2, onSelect: () => ask("delete"), danger: true, hidden: !can.delete },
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
                title="Deactivate vendor"
                message={
                    <>
                        Deactivate <span className="font-semibold text-ink">{vendor.name}</span> ({vendor.vendorCode})? It won&apos;t be offered for new work orders or stock
                        receipts. Its old work orders and receipts stay as they are.
                    </>
                }
                confirmLabel="Deactivate"
                pending={pending}
                error={error}
                onConfirm={() => run(() => setVendorStatus(vendor.id, "INACTIVE"))}
                onClose={() => setConfirm(null)}
            />

            <ConfirmDialog
                open={confirm === "delete"}
                title="Delete vendor"
                message={
                    <>
                        Delete <span className="font-semibold text-ink">{vendor.name}</span> ({vendor.vendorCode})? This can&apos;t be undone. A vendor used by parts, stock
                        receipts or work orders can&apos;t be deleted — deactivate it instead.
                    </>
                }
                confirmLabel="Delete"
                pending={pending}
                error={error}
                onConfirm={() => run(() => deleteVendor(vendor.id))}
                onClose={() => setConfirm(null)}
            />

            {/* Edit: the same form as Add, filled with this vendor — mounts only while open */}
            <Modal open={editing} onClose={() => setEditing(false)} className="max-w-3xl" icon={Truck} title="Edit Vendor" description={vendor.vendorCode}>
                {editing && <VendorForm services={services} vendor={vendor} onCancel={() => setEditing(false)} onSaved={() => setEditing(false)} />}
            </Modal>
        </>
    );
}
