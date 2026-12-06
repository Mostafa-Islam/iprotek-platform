"use client";
/**
 * File: features/maintenance/components/add-category-button.tsx
 * Purpose: "Add" button of one category section (Assets, Parts, Work Orders, PM) —
 *          opens the Add Category modal for that type.
 */
import { useState } from "react";
import { Plus, Tags } from "lucide-react";
import Modal from "@/components/ui/modal";
import { CATEGORY_TYPE_INFO, type CategoryType } from "../types";
import CategoryForm from "./category-form";

export default function AddCategoryButton({ type }: { type: CategoryType }) {
    const [open, setOpen] = useState(false);
    const label = CATEGORY_TYPE_INFO[type].label;

    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(true)}
                className="inline-flex h-9 items-center gap-2 rounded-control bg-primary-600 px-4 font-medium text-white hover:bg-primary-700"
            >
                <Plus className="size-4" />
                Add Category
            </button>

            {/* The form mounts only while open → it always starts empty */}
            <Modal open={open} onClose={() => setOpen(false)} className="max-w-2xl" icon={Tags} title={`Add ${label} Category`} description={CATEGORY_TYPE_INFO[type].description}>
                {open && <CategoryForm type={type} onCancel={() => setOpen(false)} onSaved={() => setOpen(false)} />}
            </Modal>
        </>
    );
}
