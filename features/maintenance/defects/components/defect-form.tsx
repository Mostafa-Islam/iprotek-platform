"use client";
/**
 * File: features/maintenance/defects/components/defect-form.tsx
 * Purpose: Report / Edit Defect form (one form for both) — what (title, description, DEFECT category, severity), where
 *          (core LocationPicker, common areas allowed), who found it and when (staff — default me —, a resident of the
 *          building, or an inspection with a typed name; the reported date decides eligibility) and photos (Add only,
 *          kind "Reported"). While the place and date are filled, the DLP check (THE API rule) shows whether a contractor's
 *          period covers it. Edit: place and date only while "Reported" (the API refuses later, 409).
 */
import { useEffect, useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Bug, Camera, Loader2, MapPin, ShieldCheck, ShieldX, UserRound } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import FileDrop from "@/components/ui/form/file-drop";
import FormSection from "@/components/ui/form/form-section";
import LocationPicker, { type LocationValue } from "@/features/locations/components/location-picker";
import { acceptFor, uploadProblem } from "@/lib/upload-checks";
import { cn } from "@/lib/utils";
import { createDefect, previewEligibility, updateDefect } from "../actions";
import { emptyDefectValues, toDefectFormValues, toDefectPayload } from "../payload";
import { defectFormSchema, type DefectFormValues } from "../schema";
import { SEVERITY_HINT, SEVERITY_OPTIONS, SOURCE_LABEL } from "../tones";
import { DEFECT_SOURCES, MAX_DEFECT_PHOTO_MB, MAX_DEFECT_PHOTOS, type Defect, type DefectFormOptions, type EligibilityPreview } from "../types";

type DefectFormProps = {
    options: DefectFormOptions;
    today: string; // "YYYY-MM-DD" in the company time zone (default reported date, max of the date input)
    defect?: Defect; // given → Edit mode
    onCancel: () => void;
    onSaved: (message: string) => void;
};

export default function DefectForm({ options, today, defect, onCancel, onSaved }: DefectFormProps) {
    const [photos, setPhotos] = useState<File[]>([]);
    const [photoError, setPhotoError] = useState<string | null>(null);
    const [check, setCheck] = useState<EligibilityPreview | null>(null);
    const [checking, startCheck] = useTransition();

    const {
        register,
        control,
        handleSubmit,
        setValue,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<DefectFormValues>({
        resolver: zodResolver(defectFormSchema),
        mode: "onTouched",
        defaultValues: defect ? toDefectFormValues(defect) : emptyDefectValues(today, options.myStaffId),
    });

    const [buildingId, levelId, unitId, source, reportedOn] = useWatch({ control, name: ["buildingId", "levelId", "unitId", "source", "reportedOn"] });
    // Place and date decide eligibility → only while "Reported"
    const placeLocked = !!defect && defect.status !== "REPORTED";

    const setPlace = (next: LocationValue) => {
        setValue("buildingId", next.buildingId, { shouldValidate: true, shouldDirty: true });
        setValue("levelId", next.levelId, { shouldDirty: true });
        setValue("unitId", next.unitId, { shouldDirty: true });
    };

    // Live DLP check (debounced): the API's rule for this place and date
    useEffect(() => {
        if (!buildingId || !/^\d{4}-\d{2}-\d{2}$/.test(reportedOn)) return;
        const timer = setTimeout(() => {
            startCheck(async () => {
                const result = await previewEligibility({ buildingId, levelId: levelId || undefined, unitId: levelId && unitId ? unitId : undefined, reportedOn });
                setCheck(result ?? null);
            });
        }, 300);
        return () => clearTimeout(timer);
    }, [buildingId, levelId, unitId, reportedOn]);

    // Residents of the chosen building (reporter = a resident)
    const residents = options.residents.filter((r) => !buildingId || r.buildingId === buildingId);

    // Quick photo checks (count, size, type) — the API decides by the bytes
    const choosePhotos = (files: File[]) => {
        const problem = uploadProblem(files, { kinds: ["image"], maxMb: { image: MAX_DEFECT_PHOTO_MB }, maxCount: MAX_DEFECT_PHOTOS, already: 0, countLabel: "photos per defect" });
        setPhotoError(problem);
        if (!problem) setPhotos(files);
    };

    // Save (report or edit); photos go in the same Server Action call as FormData
    const onSubmit = async (values: DefectFormValues) => {
        const payload = toDefectPayload(values);
        if (defect) {
            const result = await updateDefect(defect.id, payload);
            if (!result.ok) return setError("root", { message: result.error });
            return onSaved(`${defect.defectNumber} saved`);
        }
        const form = new FormData();
        photos.forEach((p) => form.append("photos", p, p.name));
        const result = await createDefect(payload, form);
        if (!result.ok) return setError("root", { message: result.error });
        onSaved(result.data.photoError ? `${result.data.defectNumber} reported, but the photos failed: ${result.data.photoError}` : `${result.data.defectNumber} reported`);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex max-h-[calc(90vh-80px)] flex-col">
            <div className="flex-1 space-y-8 overflow-y-auto p-6">
                {/* ---------- What ---------- */}
                <FormSection icon={Bug} title="What is the defect?">
                    <Field label="Title" htmlFor="title" required error={errors.title?.message}>
                        <input id="title" {...register("title")} aria-invalid={!!errors.title} placeholder="e.g. Water seepage at bathroom ceiling" className={cn(inputClass, "h-10")} />
                    </Field>
                    <Field label="Description" htmlFor="description" required error={errors.description?.message}>
                        <textarea id="description" rows={4} {...register("description")} aria-invalid={!!errors.description} placeholder="What, where exactly, since when" className={cn(inputClass, "py-2")} />
                    </Field>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Category" htmlFor="categoryId" hint={options.categories.length ? undefined : "Add defect categories in Settings → Categories"}>
                            <select id="categoryId" {...register("categoryId")} className={cn(inputClass, "h-10")}>
                                <option value="">No category</option>
                                {options.categories.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.name}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field label="Severity" htmlFor="severity" required error={errors.severity?.message}>
                            <select id="severity" {...register("severity")} className={cn(inputClass, "h-10")}>
                                {SEVERITY_OPTIONS.map((s) => (
                                    <option key={s.value} value={s.value}>
                                        {s.label} — {SEVERITY_HINT[s.value]}
                                    </option>
                                ))}
                            </select>
                        </Field>
                    </div>
                </FormSection>

                {/* ---------- Where ---------- */}
                <FormSection icon={MapPin} title="Where?">
                    {placeLocked ? (
                        <p className="text-small text-ink-2">
                            {[defect?.buildingName, defect?.levelName, defect?.unitNumber].filter(Boolean).join(" • ")} — already assessed, the place can&apos;t change.
                        </p>
                    ) : (
                        <LocationPicker
                            buildings={options.buildings}
                            levels={options.levels}
                            units={options.units}
                            value={{ buildingId, levelId, unitId }}
                            onChange={setPlace}
                            errors={{ buildingId: errors.buildingId?.message }}
                            allowAreas
                        />
                    )}
                </FormSection>

                {/* ---------- Who and when ---------- */}
                <FormSection icon={UserRound} title="Who found it, and when?">
                    <div role="radiogroup" aria-label="Found by" className="grid grid-cols-3 gap-2">
                        {DEFECT_SOURCES.map((s) => (
                            <button
                                key={s}
                                type="button"
                                role="radio"
                                aria-checked={source === s}
                                onClick={() => setValue("source", s, { shouldValidate: true })}
                                className={cn("h-10 rounded-control border font-medium", source === s ? "border-primary-500 bg-primary-50 text-primary-700" : "border-border bg-surface text-ink-2 hover:bg-bg")}
                            >
                                {SOURCE_LABEL[s]}
                            </button>
                        ))}
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        {source === "STAFF" && (
                            <Field label="Staff member" htmlFor="reporterStaffId" hint="Empty = you">
                                <select id="reporterStaffId" {...register("reporterStaffId")} className={cn(inputClass, "h-10")}>
                                    <option value="">Me</option>
                                    {options.staff.map((s) => (
                                        <option key={s.id} value={s.id}>
                                            {s.name} ({s.employeeId})
                                        </option>
                                    ))}
                                </select>
                            </Field>
                        )}
                        {source === "RESIDENT" && (
                            <Field label="Resident" htmlFor="reporterResidentId" required error={errors.reporterResidentId?.message}>
                                <select id="reporterResidentId" {...register("reporterResidentId")} aria-invalid={!!errors.reporterResidentId} className={cn(inputClass, "h-10")}>
                                    <option value="">Select the resident</option>
                                    {residents.map((r) => (
                                        <option key={r.id} value={r.id}>
                                            {r.name}
                                        </option>
                                    ))}
                                </select>
                            </Field>
                        )}
                        {source === "INSPECTION" && (
                            <Field label="Inspection / inspector" htmlFor="reporterName" error={errors.reporterName?.message} hint="Empty = your name">
                                <input id="reporterName" {...register("reporterName")} placeholder="e.g. Handover snagging walk" className={cn(inputClass, "h-10")} />
                            </Field>
                        )}
                        <Field label="Reported on" htmlFor="reportedOn" required error={errors.reportedOn?.message} hint="Decides whether the DLP covers it">
                            <input id="reportedOn" type="date" max={today} disabled={placeLocked} {...register("reportedOn")} aria-invalid={!!errors.reportedOn} className={cn(inputClass, "h-10")} />
                        </Field>
                    </div>

                    {/* Live DLP check (the API's rule) */}
                    {buildingId && !placeLocked && (
                        <div
                            role="status"
                            className={cn(
                                "flex items-start gap-2 rounded-control border px-3 py-2 text-small",
                                !check ? "border-border bg-bg text-ink-3" : check.eligible ? "border-success-line bg-success-soft text-success-ink" : "border-warning-line bg-warning-soft text-warning-ink"
                            )}
                        >
                            {checking || !check ? <Loader2 className="mt-0.5 size-4 shrink-0 animate-spin" /> : check.eligible ? <ShieldCheck className="mt-0.5 size-4 shrink-0" /> : <ShieldX className="mt-0.5 size-4 shrink-0" />}
                            <span>{check ? `DLP check: ${check.reason}` : "Checking the DLP…"}</span>
                        </div>
                    )}
                </FormSection>

                {/* ---------- Photos (Add only; later on the defect page) ---------- */}
                {!defect && (
                    <FormSection icon={Camera} title="Photos">
                        <FileDrop
                            icon={Camera}
                            title="Add photos of the defect"
                            hint={`JPG, PNG or WebP · up to ${MAX_DEFECT_PHOTOS} photos, ${MAX_DEFECT_PHOTO_MB} MB each`}
                            accept={acceptFor(["image"])}
                            value={photos}
                            onChange={choosePhotos}
                        />
                        {photoError && <p className="text-caption text-danger-ink">{photoError}</p>}
                    </FormSection>
                )}
            </div>

            {/* ---------- Footer ---------- */}
            <div className="flex items-center justify-end gap-2 border-t border-border bg-bg/60 px-6 py-4">
                {errors.root && <p role="alert" className="me-auto text-small font-medium text-danger">{errors.root.message}</p>}
                <button type="button" onClick={onCancel} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                    Cancel
                </button>
                <button type="submit" disabled={isSubmitting} className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60">
                    {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                    {defect ? "Save Changes" : "Report Defect"}
                </button>
            </div>
        </form>
    );
}
