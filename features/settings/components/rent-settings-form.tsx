"use client";
/**
 * File: features/settings/components/rent-settings-form.tsx
 * Purpose: Settings → Leasing, second card (Step 39, key "rent"): grace days before rent is late, the default bank charge of a
 *          bounced cheque (recorded only) four-eyes on deposit refunds, and the facility
 *          block of units with overdue rent (Step 40). Read-only until "Edit" (needs "settings.edit").
 */
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Banknote, CheckCircle2, Loader2, Pencil } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import Switch from "@/components/ui/form/switch";
import SectionCard from "@/components/ui/section-card";
import { cn } from "@/lib/utils";
import { saveSetting } from "../actions";
import { rentSettingsSchema, type RentSettings } from "../schema";
import type { SettingResult } from "../types";
import LastSaved from "./last-saved";

export default function RentSettingsForm({ initial, canEdit }: { initial: SettingResult<RentSettings>; canEdit: boolean }) {
    const [saved, setSaved] = useState<SettingResult<RentSettings>>(initial);
    const [editing, setEditing] = useState(false);
    const [message, setMessage] = useState<string | null>(null);
    const {
        control,
        register,
        handleSubmit,
        reset,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<RentSettings>({ resolver: zodResolver(rentSettingsSchema), mode: "onChange", defaultValues: initial.value });

    // Save the whole value, then back to read-only
    const onSubmit = async (values: RentSettings) => {
        const result = await saveSetting("rent", values);
        if (!result.ok) return setError("root", { message: result.error });
        setSaved(result.data);
        reset(result.data.value);
        setEditing(false);
        setMessage("Settings saved");
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
            <SectionCard icon={Banknote} title="Rent, cheques and deposits" description="Used from now on for every lease — also for rent that is already due">
                <div className="space-y-5">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Grace days" htmlFor="graceDays" error={errors.graceDays?.message} hint="Rent is late after the due date + these days">
                            <input id="graceDays" type="number" min={0} max={30} disabled={!editing} {...register("graceDays", { valueAsNumber: true })} className={cn(inputClass, "h-9")} />
                        </Field>
                        <Field label="Bounced cheque charge (QAR)" htmlFor="bouncedChequeFee" error={errors.bouncedChequeFee?.message} hint="Default bank charge — recorded only, not billed to the tenant">
                            <input id="bouncedChequeFee" type="number" min={0} step="0.01" disabled={!editing} {...register("bouncedChequeFee", { valueAsNumber: true })} className={cn(inputClass, "h-9")} />
                        </Field>
                    </div>
                    <Controller
                        control={control}
                        name="refundFourEyes"
                        render={({ field }) => <Switch checked={field.value} onChange={field.onChange} label="Four-eyes on deposit refunds" description="The person who asked for a refund can't approve it" disabled={!editing} />}
                    />

                    {/* ---------- Facility block for overdue rent (Step 40) ---------- */}
                    <div className="space-y-4 border-t border-border pt-5">
                        <Controller
                            control={control}
                            name="restrictOnArrears"
                            render={({ field }) => (
                                <Switch
                                    checked={field.value}
                                    onChange={field.onChange}
                                    label="Block facility bookings when rent is overdue"
                                    description="The unit's residents can't book until the rent is paid. Blocks set by hand are never touched. A change here counts within the hour."
                                    disabled={!editing}
                                />
                            )}
                        />
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field label="Overdue for more than (days)" htmlFor="restrictAfterDays" error={errors.restrictAfterDays?.message} hint="After the due date (and after the grace days)">
                                <input id="restrictAfterDays" type="number" min={0} max={365} disabled={!editing} {...register("restrictAfterDays", { valueAsNumber: true })} className={cn(inputClass, "h-9")} />
                            </Field>
                            <Field label="At least (QAR)" htmlFor="restrictMinAmount" error={errors.restrictMinAmount?.message} hint="Total of the rent that is that late">
                                <input id="restrictMinAmount" type="number" min={0} step="0.01" disabled={!editing} {...register("restrictMinAmount", { valueAsNumber: true })} className={cn(inputClass, "h-9")} />
                            </Field>
                        </div>
                    </div>

                    {errors.root && <p role="alert" className="text-small font-medium text-danger">{errors.root.message}</p>}
                    <div className="flex items-center justify-end gap-2">
                        {message && !editing && (
                            <p role="status" className="flex items-center gap-1.5 text-small font-medium text-success-ink">
                                <CheckCircle2 className="size-4" />
                                {message}
                            </p>
                        )}
                        {canEdit &&
                            (editing ? (
                                <>
                                    <button
                                        key="cancel"
                                        type="button"
                                        onClick={() => {
                                            reset(saved.value);
                                            setEditing(false);
                                        }}
                                        className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg"
                                    >
                                        Cancel
                                    </button>
                                    <button key="save" type="submit" disabled={isSubmitting} className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60">
                                        {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                                        Save Changes
                                    </button>
                                </>
                            ) : (
                                <button
                                    key="edit"
                                    type="button"
                                    onClick={() => {
                                        setMessage(null);
                                        setEditing(true);
                                    }}
                                    className="inline-flex h-10 items-center gap-2 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg"
                                >
                                    <Pencil className="size-4" />
                                    Edit
                                </button>
                            ))}
                    </div>
                </div>
            </SectionCard>
            <LastSaved updatedAt={saved.updatedAt} updatedByName={saved.updatedByName} />
        </form>
    );
}
