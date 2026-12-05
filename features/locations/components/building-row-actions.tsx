"use client";
/**
 * File: features/locations/components/building-row-actions.tsx
 * Purpose: "⋯" menu for one building row: delete (with its levels and units).
 *          Edit comes in a later step.
 */
import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import RowMenu from "@/components/ui/row-menu";
import { deleteBuilding } from "../actions";
import type { Building } from "../types";

type BuildingRowActionsProps = { building: Pick<Building, "id" | "name" | "levels" | "units"> };

export default function BuildingRowActions({ building }: BuildingRowActionsProps) {
    const [open, setOpen] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    // Delete through the Server Action; keep the popup open with the error if it fails
    const remove = () =>
        startTransition(async () => {
            const result = await deleteBuilding(building.id);
            if (!result.ok) return setError(result.error);
            setOpen(false);
        });

    return (
        <>
            <RowMenu
                items={[
                    {
                        label: "Delete",
                        icon: Trash2,
                        danger: true,
                        onSelect: () => {
                            setError(null);
                            setOpen(true);
                        },
                    },
                ]}
            />

            <ConfirmDialog
                open={open}
                title="Delete building"
                message={
                    <>
                        Delete <span className="font-semibold text-ink">{building.name}</span> with its {building.levels} levels and all units? This can&apos;t be undone.
                    </>
                }
                confirmLabel="Delete building"
                pending={pending}
                error={error}
                onConfirm={remove}
                onClose={() => setOpen(false)}
            />
        </>
    );
}