"use client";
/**
 * File: features/maintenance/dlp-periods/components/dlp-period-form.tsx
 * Purpose: Add / Edit DLP Period form (one form for both) — where (building + whole building, or only some levels
 *          (every unit on them) and units), who (the responsible contractor = an active vendor, contract reference), when
 *          (handover date, end date — empty = handover + the company's default months, shown as a preview) and retention
 *          (amount in QAR + notes, information only). Pass "period" to edit. The API checks everything again.
 */
import { useMemo } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarRange, Check, HardHat, Loader2, MapPin, Wallet } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import FormSection from "@/components/ui/form/form-section";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { createDlpPeriod, updateDlpPeriod } from "../actions";
import { defaultEndDate, EMPTY_DLP_PERIOD_VALUES, toDlpPeriodFormValues, toDlpPeriodPayload } from "../payload";
import { dlpPeriodFormSchema, type DlpPeriodFormValues } from "../schema";
import type { DlpPeriod, DlpPeriodFormOptions } from "../types";

type DlpPeriodFormProps = {
    options: DlpPeriodFormOptions;
    period?: DlpPeriod; // given → Edit mode
    onCancel: () => void;
    onSaved: (message: string) => void;
};

export default function DlpPeriodForm({ options, period, onCancel, onSaved }: DlpPeriodFormProps) {
    const {
        register,
        control,
        handleSubmit,
        setValue,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<DlpPeriodFormValues>({
        resolver: zodResolver(dlpPeriodFormSchema),
        mode: "onTouched",
        defaultValues: period ? toDlpPeriodFormValues(period) : EMPTY_DLP_PERIOD_VALUES,
    });

    const [buildingId, coverage, levelIds, handoverDate, endDate] = useWatch({ control, name: ["buildingId", "coverage", "levelIds", "handoverDate", "endDate"] });

    // Levels of the building (top floor first is the API order) and units NOT already covered by a chosen level
    const levels = useMemo(() => options.levels.filter((l) => l.buildingId === buildingId), [options.levels, buildingId]);
    const units = useMemo(() => options.units.filter((u) => u.buildingId === buildingId && !levelIds.includes(u.levelId)), [options.units, buildingId, levelIds]);
    const levelCode = (id: string) => options.levels.find((l) => l.id === id)?.code ?? "";

    // The contractor list keeps the current one even if it became inactive
    const vendors = period && !options.vendors.some((v) => v.id === period.vendorId) ? [...options.vendors, { id: period.vendorId, vendorCode: period.vendorCode, name: `${period.vendorName} (inactive)` }] : options.vendors;

    // End date preview when left empty
    const previewEnd = handoverDate && !endDate ? defaultEndDate(handoverDate, options.defaultDlpMonths) : null;

    // A new building clears the chosen levels / units
    const changeBuilding = (id: string) => {
        setValue("buildingId", id, { shouldValidate: true, shouldDirty: true });
        setValue("levelIds", []);
        setValue("unitIds", []);
    };

    // Save (create or update); API errors go to the footer
    const onSubmit = async (values: DlpPeriodFormValues) => {
        const payload = toDlpPeriodPayload(values);
        if (period) {
            const result = await updateDlpPeriod(period.id, payload);
            if (!result.ok) return setError("root", { message: result.error });
            return onSaved(`${period.code} saved`);
        }
        const result = await createDlpPeriod(payload);
        if (!result.ok) return setError("root", { message: result.error });
        onSaved(`${result.data.code} added`);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex max-h-[calc(90vh-80px)] flex-col">
            <div className="flex-1 space-y-8 overflow-y-auto p-6">
                {/* ---------- Where ---------- */}
                <FormSection icon={MapPin} title="Where">
                    <Field label="Building" htmlFor="buildingId" required error={errors.buildingId?.message} hint={period && period.defectCount > 0 ? "Can't change: this period has defects" : undefined}>
                        <select
                            id="buildingId"
                            value={buildingId}
                            onChange={(e) => changeBuilding(e.target.value)}
                            disabled={!!period && period.defectCount > 0}
                            aria-invalid={!!errors.buildingId}
                            className={cn(inputClass, "h-10")}
                        >
                            <option value="">Select a building</option>
                            {options.buildings.map((b) => (
                                <option key={b.id} value={b.id}>
                                    {b.code} — {b.name}
                                </option>
                            ))}
                        </select>
                    </Field>

                    {/* Whole building or only some levels / units */}
                    <div role="radiogroup" aria-label="Coverage" className="grid gap-2 sm:grid-cols-2">
                        {(["whole", "some"] as const).map((c) => (
                            <button
                                key={c}
                                type="button"
                                role="radio"
                                aria-checked={coverage === c}
                                onClick={() => setValue("coverage", c, { shouldValidate: true })}
                                className={cn(
                                    "rounded-control border px-4 py-3 text-start",
                                    coverage === c ? "border-primary-500 bg-primary-50" : "border-border bg-surface hover:bg-bg"
                                )}
                            >
                                <p className="font-medium text-ink">{c === "whole" ? "Whole building" : "Some levels / units"}</p>
                                <p className="text-caption text-ink-3">{c === "whole" ? "Every unit and common area" : "e.g. an MEP subcontractor for some floors"}</p>
                            </button>
                        ))}
                    </div>

                    {coverage === "some" && buildingId && (
                        <div className="space-y-4">
                            {/* Levels as toggle chips (a level covers every unit on it) */}
                            <Controller
                                control={control}
                                name="levelIds"
                                render={({ field }) => (
                                    <Field label="Levels" htmlFor="levels" error={errors.levelIds?.message} hint="A chosen level covers every unit and area on it">
                                        <div id="levels" className="flex flex-wrap gap-2">
                                            {levels.map((l) => {
                                                const on = field.value.includes(l.id);
                                                return (
                                                    <button
                                                        key={l.id}
                                                        type="button"
                                                        aria-pressed={on}
                                                        onClick={() => field.onChange(on ? field.value.filter((x) => x !== l.id) : [...field.value, l.id])}
                                                        className={cn(
                                                            "inline-flex h-8 items-center gap-1 rounded-full border px-3 text-small font-medium",
                                                            on ? "border-primary-500 bg-primary-50 text-primary-700" : "border-border bg-surface text-ink-2 hover:border-primary-500"
                                                        )}
                                                    >
                                                        {on && <Check className="size-3.5" />}
                                                        {l.code} · {l.name}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </Field>
                                )}
                            />

                            {/* Single units on the other levels */}
                            <Controller
                                control={control}
                                name="unitIds"
                                render={({ field }) => (
                                    <Field label="Units" htmlFor="units" hint="Only units on levels you didn't choose above">
                                        <div id="units" className="grid max-h-48 gap-1 overflow-y-auto rounded-control border border-border p-2 sm:grid-cols-3">
                                            {units.length === 0 && <p className="text-caption text-ink-3 sm:col-span-3">No other units</p>}
                                            {units.map((u) => (
                                                <label key={u.id} className="flex items-center gap-2 rounded-control px-2 py-1 text-small hover:bg-bg">
                                                    <input
                                                        type="checkbox"
                                                        checked={field.value.includes(u.id)}
                                                        onChange={(e) => field.onChange(e.target.checked ? [...field.value, u.id] : field.value.filter((x) => x !== u.id))}
                                                        className="size-4 accent-primary-600"
                                                    />
                                                    <span className="font-mono">{u.number}</span>
                                                    <span className="text-caption text-ink-3">{levelCode(u.levelId)}</span>
                                                </label>
                                            ))}
                                        </div>
                                    </Field>
                                )}
                            />
                        </div>
                    )}
                </FormSection>

                {/* ---------- Contractor ---------- */}
                <FormSection icon={HardHat} title="Responsible contractor">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Contractor" htmlFor="vendorId" required error={errors.vendorId?.message} hint="From Vendors (active ones)">
                            <select id="vendorId" {...register("vendorId")} aria-invalid={!!errors.vendorId} className={cn(inputClass, "h-10")}>
                                <option value="">Select the contractor</option>
                                {vendors.map((v) => (
                                    <option key={v.id} value={v.id}>
                                        {v.name} ({v.vendorCode})
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field label="Contract / handover reference" htmlFor="contractRef" error={errors.contractRef?.message}>
                            <input id="contractRef" {...register("contractRef")} placeholder="e.g. Taking-over certificate TOC-2026-014" className={cn(inputClass, "h-10")} />
                        </Field>
                    </div>
                </FormSection>

                {/* ---------- Dates ---------- */}
                <FormSection icon={CalendarRange} title="Defect Liability Period">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Handover date" htmlFor="handoverDate" required error={errors.handoverDate?.message}>
                            <input id="handoverDate" type="date" {...register("handoverDate")} aria-invalid={!!errors.handoverDate} className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field
                            label="DLP end date"
                            htmlFor="endDate"
                            error={errors.endDate?.message}
                            hint={previewEnd ? `Empty = ${options.defaultDlpMonths} months: ${formatDate(previewEnd)}` : `Empty = handover + ${options.defaultDlpMonths} months (Settings → Defects)`}
                        >
                            <input id="endDate" type="date" {...register("endDate")} aria-invalid={!!errors.endDate} className={cn(inputClass, "h-10")} />
                        </Field>
                    </div>
                </FormSection>

                {/* ---------- Retention ---------- */}
                <FormSection icon={Wallet} title="Retention (information only)">
                    <div className="grid gap-4 sm:grid-cols-3">
                        <Field label="Retention amount (QAR)" htmlFor="retentionAmount" error={errors.retentionAmount?.message}>
                            <input id="retentionAmount" inputMode="decimal" {...register("retentionAmount")} placeholder="e.g. 250000" className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="Retention notes" htmlFor="retentionNotes" error={errors.retentionNotes?.message} className="sm:col-span-2">
                            <input id="retentionNotes" {...register("retentionNotes")} placeholder="e.g. 5 % — half released at handover, half at the end of DLP" className={cn(inputClass, "h-10")} />
                        </Field>
                    </div>
                    <Field label="Notes" htmlFor="notes" error={errors.notes?.message}>
                        <textarea id="notes" rows={3} {...register("notes")} className={cn(inputClass, "py-2")} />
                    </Field>
                </FormSection>
            </div>

            {/* ---------- Footer ---------- */}
            <div className="flex items-center justify-end gap-2 border-t border-border bg-bg/60 px-6 py-4">
                {errors.root && <p role="alert" className="me-auto text-small font-medium text-danger">{errors.root.message}</p>}
                <button type="button" onClick={onCancel} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                    Cancel
                </button>
                <button type="submit" disabled={isSubmitting} className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60">
                    {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                    {period ? "Save Changes" : "Add DLP Period"}
                </button>
            </div>
        </form>
    );
}
