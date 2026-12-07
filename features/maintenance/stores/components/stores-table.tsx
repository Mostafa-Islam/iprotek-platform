"use client";
/**
 * File: features/maintenance/stores/components/stores-table.tsx
 * Purpose: Settings → Stores list: name, place, parts held, stock value, status, and (with spare-parts.edit)
 *          "Add Store" + ⋯ Edit / Delete. Delete is refused by the API (409) once the store has stock movements.
 */
import { useMemo, useState, useTransition } from "react";
import { Pencil, Plus, Trash2, Warehouse } from "lucide-react";
import Badge from "@/components/ui/badge";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import DataTable from "@/components/ui/data-table/data-table";
import ColumnHeader from "@/components/ui/data-table/column-header";
import { columnHelper } from "@/components/ui/data-table/features";
import Modal from "@/components/ui/modal";
import RowMenu from "@/components/ui/row-menu";
import { formatMoney } from "@/lib/format";
import { deleteStore } from "../actions";
import type { Store, StoreFormOptions } from "../types";
import StoreForm from "./store-form";

const col = columnHelper<Store>();

type StoresTableProps = { data: Store[]; options: StoreFormOptions; canEdit: boolean };

export default function StoresTable({ data, options, canEdit }: StoresTableProps) {
    // Open form: null = closed, "new" = Add, a store = Edit
    const [form, setForm] = useState<Store | "new" | null>(null);
    const [deleting, setDeleting] = useState<Store | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    const remove = (store: Store) =>
        startTransition(async () => {
            const result = await deleteStore(store.id);
            if (!result.ok) return setError(result.error);
            setDeleting(null);
        });

    const columns = useMemo(
        () =>
            col.columns([
                col.accessor("name", {
                    header: ({ column }) => <ColumnHeader column={column} title="Store" />,
                    cell: ({ row }) => (
                        <div>
                            <p className="font-semibold text-ink">{row.original.name}</p>
                            {row.original.notes && <p className="max-w-72 truncate text-caption text-ink-3">{row.original.notes}</p>}
                        </div>
                    ),
                }),
                col.accessor((s) => s.buildingName ?? "", {
                    id: "place",
                    header: () => <span>Location</span>,
                    cell: ({ row }) =>
                        row.original.buildingName ? (
                            <div>
                                <p className="font-medium text-ink">{row.original.buildingName}</p>
                                <p className="text-caption text-ink-3">{[row.original.levelName, row.original.unitNumber].filter(Boolean).join(" • ") || "Whole building"}</p>
                            </div>
                        ) : (
                            <span className="text-small text-ink-3">No fixed place</span>
                        ),
                    enableSorting: false,
                }),
                col.accessor("partCount", {
                    header: ({ column }) => <ColumnHeader column={column} title="Parts held" />,
                    cell: ({ getValue }) => <span className="tabular-nums">{getValue()}</span>,
                    meta: { className: "w-32" },
                }),
                col.accessor("stockValue", {
                    header: ({ column }) => <ColumnHeader column={column} title="Stock value" />,
                    cell: ({ getValue }) => <span className="tabular-nums">{formatMoney(getValue())}</span>,
                    meta: { className: "w-36" },
                }),
                col.accessor("status", {
                    header: ({ column }) => <ColumnHeader column={column} title="Status" />,
                    cell: ({ getValue }) => (
                        <Badge tone={getValue() === "ACTIVE" ? "success" : "neutral"} dot>
                            {getValue() === "ACTIVE" ? "Active" : "Inactive"}
                        </Badge>
                    ),
                    meta: { className: "w-28" },
                }),
                col.display({
                    id: "actions",
                    header: () => <span>Actions</span>,
                    cell: ({ row }) =>
                        canEdit && (
                            <RowMenu
                                items={[
                                    { label: "Edit", icon: Pencil, onSelect: () => setForm(row.original) },
                                    {
                                        label: "Delete",
                                        icon: Trash2,
                                        danger: true,
                                        onSelect: () => {
                                            setError(null);
                                            setDeleting(row.original);
                                        },
                                    },
                                ]}
                            />
                        ),
                    meta: { className: "w-20" },
                }),
            ]),
        [canEdit]
    );

    return (
        <>
            {canEdit && (
                <div className="mb-4 flex justify-end">
                    <button type="button" onClick={() => setForm("new")} className="inline-flex h-9 items-center gap-2 rounded-control bg-primary-600 px-4 font-medium text-white hover:bg-primary-700">
                        <Plus className="size-4" />
                        Add Store
                    </button>
                </div>
            )}

            <DataTable
                columns={columns}
                data={data}
                getRowId={(s) => s.id}
                showTips={false}
                emptyState={
                    <div className="flex flex-col items-center gap-2">
                        <Warehouse className="size-8 text-ink-3" />
                        <p className="font-medium text-ink">No stores yet</p>
                        <p className="text-small">Add the store rooms where spare parts are kept.</p>
                    </div>
                }
            />

            {/* Add / Edit — mounts only while open */}
            <Modal open={!!form} onClose={() => setForm(null)} className="max-w-2xl" icon={Warehouse} title={form === "new" ? "Add Store" : "Edit Store"} description="Where spare parts are kept">
                {form && <StoreForm options={options} store={form === "new" ? undefined : form} onCancel={() => setForm(null)} onSaved={() => setForm(null)} />}
            </Modal>

            <ConfirmDialog
                open={!!deleting}
                title="Delete store"
                message={
                    <>
                        Delete <span className="font-semibold text-ink">{deleting?.name}</span>? A store that ever held stock can&apos;t be deleted — set it to Inactive instead.
                    </>
                }
                confirmLabel="Delete"
                pending={pending}
                error={error}
                onConfirm={() => deleting && remove(deleting)}
                onClose={() => setDeleting(null)}
            />
        </>
    );
}
