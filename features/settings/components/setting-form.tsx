"use client";
/**
 * File: features/settings/components/setting-form.tsx
 * Purpose: The frame of a settings card that saves one key (Step 44): read-only until "Edit", save, the API's error, "last saved". The fields
 *          are given as a function of the form (react-hook-form) and "editing".
 */
import { useState } from "react";
import { useForm, type DefaultValues, type FieldValues, type Resolver, type UseFormReturn } from "react-hook-form";
import type { LucideIcon } from "lucide-react";
import SectionCard from "@/components/ui/section-card";
import { saveSetting } from "../actions";
import type { SettingValues } from "../schema";
import type { SettingKey, SettingResult } from "../types";
import EditButtons from "./edit-buttons";
import LastSaved from "./last-saved";

type SettingFormProps<K extends SettingKey> = {
    settingKey: K;
    initial: SettingResult<SettingValues[K]>;
    resolver: Resolver<SettingValues[K] & FieldValues>;
    canEdit: boolean;
    icon: LucideIcon;
    title: string;
    description?: string;
    children: (form: UseFormReturn<SettingValues[K] & FieldValues>, editing: boolean) => React.ReactNode;
};

export default function SettingForm<K extends SettingKey>({ settingKey, initial, resolver, canEdit, icon, title, description, children }: SettingFormProps<K>) {
    type Values = SettingValues[K] & FieldValues;
    const [saved, setSaved] = useState(initial);
    const [editing, setEditing] = useState(false);
    const [done, setDone] = useState(false);
    const form = useForm<Values>({ resolver, mode: "onTouched", defaultValues: initial.value as DefaultValues<Values> });
    const { errors, isSubmitting } = form.formState;

    const onSubmit = async (values: Values) => {
        const result = await saveSetting(settingKey, values as SettingValues[K]);
        if (!result.ok) return form.setError("root", { message: result.error });
        setSaved(result.data);
        form.reset(result.data.value as Values);
        setEditing(false);
        setDone(true);
    };

    return (
        <form onSubmit={form.handleSubmit(onSubmit as never)} className="space-y-4">
            <SectionCard icon={icon} title={title} description={description}>
                <div className="space-y-5">
                    {children(form, editing)}
                    <EditButtons
                        canEdit={canEdit}
                        editing={editing}
                        saving={isSubmitting}
                        saved={done}
                        error={errors.root?.message as string | undefined}
                        onEdit={() => {
                            setDone(false);
                            setEditing(true);
                        }}
                        onCancel={() => {
                            form.reset(saved.value as Values);
                            setEditing(false);
                        }}
                    />
                </div>
            </SectionCard>
            <LastSaved updatedAt={saved.updatedAt} updatedByName={saved.updatedByName} />
        </form>
    );
}
