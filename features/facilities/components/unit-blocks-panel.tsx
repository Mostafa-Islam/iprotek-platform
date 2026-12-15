"use client";
/**
 * File: features/facilities/components/unit-blocks-panel.tsx
 * Purpose: "Blocked units" (Step 37, requirement #11): units whose residents can't make new bookings, with the reason they
 *          see and the source — Manual (the office) or Rent arrears (set and cleared by the rent rule, Step 40: no button). "Block a unit" (facilities.create; units with
 *          current residents in the user's buildings) and "Allow again" (facilities.delete). Existing bookings stay.
 */
import { useMemo, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Lock, LockOpen, Plus } from "lucide-react";
import Badge from "@/components/ui/badge";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import FormattedDate from "@/components/ui/formatted-date";
import Field, { inputClass } from "@/components/ui/form/field";
import Modal from "@/components/ui/modal";
import { cn } from "@/lib/utils";
import { blockUnit, unblockUnit } from "../actions";
import { blockUnitFormSchema, type BlockUnitFormValues } from "../schema";
import type { BookingFormOptions, UnitBlock } from "../types";

type UnitBlocksPanelProps = { blocks: UnitBlock[]; options?: BookingFormOptions; can: { create: boolean; delete: boolean } };

export default function UnitBlocksPanel({ blocks, options, can }: UnitBlocksPanelProps) {
    const [adding, setAdding] = useState(false);
    const [removing, setRemoving] = useState<UnitBlock | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    // Units with current residents (one entry per unit), not blocked by hand yet
    const units = useMemo(() => {
        const blocked = new Set(blocks.filter((b) => b.source === "MANUAL").map((b) => b.unitId));
        const list = new Map((options?.residents ?? []).filter((r) => !blocked.has(r.unitId)).map((r) => [r.unitId, r.unitNumber]));
        return [...list.entries()].map(([id, number]) => ({ id, number })).sort((a, b) => a.number.localeCompare(b.number));
    }, [options, blocks]);

    const remove = (b: UnitBlock) =>
        startTransition(async () => {
            const result = await unblockUnit(b.id);
            if (!result.ok) return setError(result.error);
            setRemoving(null);
        });

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-small text-ink-3">Residents of a blocked unit can&apos;t make new bookings. Their existing bookings stay. “Rent arrears” blocks come and go with the rent (Settings → Leasing).</p>
                {can.create && options && (
                    <button type="button" onClick={() => setAdding(true)} className="inline-flex h-9 items-center gap-2 rounded-control bg-primary-600 px-4 text-small font-medium text-white hover:bg-primary-700">
                        <Plus className="size-4" /> Block a unit
                    </button>
                )}
            </div>

            {blocks.length === 0 ? (
                <p className="flex items-center gap-2 text-small text-ink-3">
                    <LockOpen className="size-4" /> No unit is blocked.
                </p>
            ) : (
                <ul className="divide-y divide-border rounded-control border border-border">
                    {blocks.map((b) => (
                        <li key={b.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                            <Lock className="size-4 text-danger-ink" />
                            <span className="w-28 font-mono font-semibold text-ink">{b.unitNumber}</span>
                            <Badge tone={b.source === "ARREARS" ? "warning" : "neutral"}>{b.source === "ARREARS" ? "Rent arrears" : "Manual"}</Badge>
                            <span className="min-w-48 flex-1 text-small text-ink-2">
                                {b.reason}
                                <span className="text-caption text-ink-3">
                                    {" "}
                                    · {b.buildingName} · {b.blockedByName}, <FormattedDate value={b.createdAt} />
                                </span>
                            </span>
                            {can.delete && b.source === "MANUAL" && (
                                <button type="button" onClick={() => (setError(null), setRemoving(b))} className="inline-flex h-8 items-center gap-1.5 rounded-control border border-border px-3 text-small font-medium text-ink-2 hover:bg-bg">
                                    <LockOpen className="size-3.5" /> Allow again
                                </button>
                            )}
                        </li>
                    ))}
                </ul>
            )}

            <Modal open={adding} onClose={() => setAdding(false)} className="max-w-lg" icon={Lock} title="Block a unit" description="Its residents can't make new facility bookings">
                {adding && <BlockForm units={units} onClose={() => setAdding(false)} />}
            </Modal>

            <ConfirmDialog
                open={!!removing}
                title="Allow bookings again"
                message={<>Let the residents of {removing?.unitNumber} book facilities again?</>}
                confirmLabel="Allow"
                pending={pending}
                error={error}
                onConfirm={() => removing && remove(removing)}
                onClose={() => setRemoving(null)}
            />
        </div>
    );
}

function BlockForm({ units, onClose }: { units: { id: string; number: string }[]; onClose: () => void }) {
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<BlockUnitFormValues>({ resolver: zodResolver(blockUnitFormSchema), defaultValues: { unitId: "", reason: "" } });

    const onSubmit = async (v: BlockUnitFormValues) => {
        const result = await blockUnit(v.unitId, v.reason);
        if (!result.ok) return setError("root", { message: result.error });
        onClose();
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col">
            <div className="space-y-4 p-6">
                <Field label="Unit" htmlFor="unitId" required error={errors.unitId?.message} hint="Units with residents now">
                    <select id="unitId" {...register("unitId")} className={cn(inputClass, "h-10")}>
                        <option value="">Select a unit</option>
                        {units.map((u) => (
                            <option key={u.id} value={u.id}>
                                {u.number}
                            </option>
                        ))}
                    </select>
                </Field>
                <Field label="Reason" htmlFor="reason" required error={errors.reason?.message} hint="Shown to the residents when they try to book">
                    <input id="reason" {...register("reason")} placeholder="e.g. Service charges unpaid — please contact the office" className={cn(inputClass, "h-10")} />
                </Field>
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-border bg-bg/60 px-6 py-4">
                {errors.root && <p role="alert" className="me-auto text-small font-medium text-danger">{errors.root.message}</p>}
                <button type="button" onClick={onClose} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                    Cancel
                </button>
                <button type="submit" disabled={isSubmitting} className="inline-flex h-10 items-center gap-2 rounded-control bg-danger px-5 font-medium text-white hover:opacity-90 disabled:opacity-60">
                    {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                    Block
                </button>
            </div>
        </form>
    );
}
