"use client";
/**
 * File: features/settings/components/services-settings-form.tsx
 * Purpose: Settings → Resident Services, first card (Step 43, key "services"): block new service orders for units with overdue rent. It
 *          uses the same block as Facility Booking, so it only works while the rent setting "block for overdue rent" is on.
 */
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ConciergeBell } from "lucide-react";
import Switch from "@/components/ui/form/switch";
import SectionCard from "@/components/ui/section-card";
import { saveSetting } from "../actions";
import { servicesSettingsSchema, type ServicesSettings } from "../schema";
import type { SettingResult } from "../types";
import EditButtons from "./edit-buttons";
import LastSaved from "./last-saved";

type ServicesSettingsFormProps = { initial: SettingResult<ServicesSettings>; canEdit: boolean; hasLeasing: boolean };

export default function ServicesSettingsForm({ initial, canEdit, hasLeasing }: ServicesSettingsFormProps) {
    const [saved, setSaved] = useState(initial);
    const [editing, setEditing] = useState(false);
    const [done, setDone] = useState(false);
    const {
        control,
        handleSubmit,
        reset,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<ServicesSettings>({ resolver: zodResolver(servicesSettingsSchema), defaultValues: initial.value });

    const onSubmit = async (values: ServicesSettings) => {
        const result = await saveSetting("services", values);
        if (!result.ok) return setError("root", { message: result.error });
        setSaved(result.data);
        reset(result.data.value);
        setEditing(false);
        setDone(true);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <SectionCard icon={ConciergeBell} title="Service requests">
                <div className="space-y-5">
                    <Controller
                        control={control}
                        name="blockOnArrears"
                        render={({ field }) => (
                            <Switch
                                checked={field.value}
                                onChange={field.onChange}
                                disabled={!editing}
                                label="Block services for units with overdue rent"
                                description={
                                    hasLeasing
                                        ? "The same units that can't book facilities. Which rent counts is set in Settings → Leasing; when that block is off there, nothing is blocked here either"
                                        : "Needs the Leasing & Contracts module: without it nothing is blocked"
                                }
                            />
                        )}
                    />
                    <EditButtons
                        canEdit={canEdit}
                        editing={editing}
                        saving={isSubmitting}
                        saved={done}
                        error={errors.root?.message}
                        onEdit={() => {
                            setDone(false);
                            setEditing(true);
                        }}
                        onCancel={() => {
                            reset(saved.value);
                            setEditing(false);
                        }}
                    />
                </div>
            </SectionCard>
            <LastSaved updatedAt={saved.updatedAt} updatedByName={saved.updatedByName} />
        </form>
    );
}
