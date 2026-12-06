"use client";
/**
 * File: features/maintenance/components/category-row-actions.tsx
 * Purpose: "⋯" menu for one category row: edit, delete.
 *          The API refuses to delete a category that is still used (409); its message is shown.
 */
import { useState, useTransition } from "react";
import { Pencil, Tags, Trash2 } from "lucide-react";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Modal from "@/components/ui/modal";
import RowMenu from "@/components/ui/row-menu";
import { deleteCategory } from "../actions";
import { CATEGORY_TYPE_INFO, type Category } from "../types";
import CategoryForm from "./category-form";

export default function CategoryRowActions({ category }: { category: Category }) {
    const [editing, setEditing] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    // Runs the delete inside a transition (pending = spinner); shows the API error if it fails
    const remove = () =>
        startTransition(async () => {
            const result = await deleteCategory(category.id);
            if (!result.ok) return setError(result.error);
            setConfirmDelete(false);
        });

    return (
        <>
            <RowMenu
                items={[
                    { label: "Edit", icon: Pencil, onSelect: () => setEditing(true) },
                    {
                        label: "Delete",
                        icon: Trash2,
                        onSelect: () => {
                            setError(null);
                            setConfirmDelete(true);
                        },
                        danger: true,
                    },
                ]}
            />

            <ConfirmDialog
                open={confirmDelete}
                title="Delete category"
                message={
                    <>
                        Delete <span className="font-semibold text-ink">{category.name}</span> ({category.code})?
                        {category.usedBy > 0 && <> It is used by {category.usedBy} record(s) — move them to another category first.</>}
                    </>
                }
                confirmLabel="Delete"
                pending={pending}
                error={error}
                onConfirm={remove}
                onClose={() => setConfirmDelete(false)}
            />

            {/* Edit — mounts only while open */}
            <Modal
                open={editing}
                onClose={() => setEditing(false)}
                className="max-w-2xl"
                icon={Tags}
                title={`Edit ${CATEGORY_TYPE_INFO[category.type].label} Category`}
                description={category.code}
            >
                {editing && <CategoryForm type={category.type} category={category} onCancel={() => setEditing(false)} onSaved={() => setEditing(false)} />}
            </Modal>
        </>
    );
}
