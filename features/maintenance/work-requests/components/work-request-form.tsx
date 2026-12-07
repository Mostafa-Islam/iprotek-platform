"use client";
/**
 * File: features/maintenance/work-requests/components/work-request-form.tsx
 * Purpose: Send / Edit Work Request form (one form for both) — what (title, description, category,
 *          priority), where (LocationPicker limited to the places this requester may use: a resident sees
 *          their own unit and the common areas of their building) and photos (up to 5, 5 MB each).
 *          Photos are checked here by count / size / type for a quick message; the API checks the real
 *          type by magic bytes. Pass "request" to edit (requester only, while Submitted).
 */
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Camera, ClipboardList, Loader2, MapPin } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import FileDrop from "@/components/ui/form/file-drop";
import FormSection from "@/components/ui/form/form-section";
import LocationPicker, { type LocationValue } from "@/features/locations/components/location-picker";
import { cn } from "@/lib/utils";
import { WO_PRIORITY_OPTIONS } from "../../work-orders/tones";
import { createWorkRequest, updateWorkRequest } from "../actions";
import { emptyWorkRequestValues, toWorkRequestFormValues, toWorkRequestPayload } from "../payload";
import { workRequestFormSchema, type WorkRequestFormValues } from "../schema";
import { MAX_PHOTO_MB, MAX_PHOTOS, type WorkRequest, type WorkRequestFormOptions } from "../types";

type WorkRequestFormProps = {
    options: WorkRequestFormOptions;
    request?: WorkRequest;  // given → Edit mode
    onCancel: () => void;
    onSaved: (message: string) => void;
};

// Types the browser says it is (quick check only — the API reads the bytes)
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export default function WorkRequestForm({ options, request, onCancel, onSaved }: WorkRequestFormProps) {
    const [photos, setPhotos] = useState<File[]>([]);
    const [photoError, setPhotoError] = useState<string | null>(null);

    const {
        register,
        control,
        handleSubmit,
        setValue,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<WorkRequestFormValues>({
        resolver: zodResolver(workRequestFormSchema),
        mode: "onTouched",
        defaultValues: request ? toWorkRequestFormValues(request) : emptyWorkRequestValues(options.defaults),
    });

    const [buildingId, levelId, unitId] = useWatch({ control, name: ["buildingId", "levelId", "unitId"] });
    const setPlace = (next: LocationValue) => {
        setValue("buildingId", next.buildingId, { shouldValidate: true, shouldDirty: true });
        setValue("levelId", next.levelId, { shouldDirty: true });
        setValue("unitId", next.unitId, { shouldDirty: true });
    };

    // Quick photo checks (count with the ones already saved, size, type)
    const already = request?.photoCount ?? 0;
    const choosePhotos = (files: File[]) => {
        setPhotoError(null);
        if (already + files.length > MAX_PHOTOS) return setPhotoError(`At most ${MAX_PHOTOS} photos per request${already ? ` (${already} already added)` : ""}`);
        const big = files.find((f) => f.size > MAX_PHOTO_MB * 1024 * 1024);
        if (big) return setPhotoError(`"${big.name}" is larger than ${MAX_PHOTO_MB} MB`);
        const wrong = files.find((f) => !IMAGE_TYPES.includes(f.type));
        if (wrong) return setPhotoError(`"${wrong.name}" is not a JPG, PNG or WebP image`);
        setPhotos(files);
    };

    // Send / save; photos go in the same Server Action call as FormData
    const onSubmit = async (values: WorkRequestFormValues) => {
        const form = new FormData();
        photos.forEach((p) => form.append("photos", p, p.name));
        const payload = toWorkRequestPayload(values);

        if (request) {
            const result = await updateWorkRequest(request.id, payload, form);
            if (!result.ok) return setError("root", { message: result.error });
            return onSaved("Request updated");
        }
        const result = await createWorkRequest(payload, form);
        if (!result.ok) return setError("root", { message: result.error });
        onSaved(result.data.photoError ? `${result.data.requestNumber} sent, but the photos failed: ${result.data.photoError}` : `${result.data.requestNumber} sent`);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex max-h-[calc(90vh-80px)] flex-col">
            <div className="flex-1 space-y-8 overflow-y-auto p-6">
                {/* ---------- What ---------- */}
                <FormSection icon={ClipboardList} title="What is the problem?">
                    <Field label="Title" htmlFor="title" required error={errors.title?.message}>
                        <input id="title" {...register("title")} aria-invalid={!!errors.title} placeholder="e.g. Kitchen tap dripping" className={cn(inputClass, "h-10")} />
                    </Field>
                    <Field label="Description" htmlFor="description" required error={errors.description?.message}>
                        <textarea id="description" rows={4} {...register("description")} aria-invalid={!!errors.description} placeholder="What happens, since when, anything the technician should know" className={cn(inputClass, "py-2")} />
                    </Field>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Category" htmlFor="categoryId">
                            <select id="categoryId" {...register("categoryId")} className={cn(inputClass, "h-10")}>
                                <option value="">Not sure</option>
                                {options.categories.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.name}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field label="How urgent?" htmlFor="priority" hint="The reviewer decides the final priority">
                            <select id="priority" {...register("priority")} className={cn(inputClass, "h-10")}>
                                <option value="">Not sure</option>
                                {WO_PRIORITY_OPTIONS.map((p) => (
                                    <option key={p.value} value={p.value}>
                                        {p.label}
                                    </option>
                                ))}
                            </select>
                        </Field>
                    </div>
                </FormSection>

                {/* ---------- Where ---------- */}
                <FormSection icon={MapPin} title="Where?">
                    {options.requesterKind === "resident" && <p className="text-small text-ink-3">Your own unit, or a common area of your building.</p>}
                    <LocationPicker
                        buildings={options.buildings}
                        levels={options.levels}
                        units={options.units}
                        value={{ buildingId, levelId, unitId }}
                        onChange={setPlace}
                        errors={{ buildingId: errors.buildingId?.message }}
                        allowAreas
                    />
                </FormSection>

                {/* ---------- Photos ---------- */}
                <FormSection icon={Camera} title="Photos">
                    <FileDrop
                        icon={Camera}
                        title="Add photos of the problem"
                        hint={`JPG, PNG or WebP · up to ${MAX_PHOTOS} photos, ${MAX_PHOTO_MB} MB each${already ? ` · ${already} already added` : ""}`}
                        accept="image/jpeg,image/png,image/webp"
                        value={photos}
                        onChange={choosePhotos}
                    />
                    {photoError && <p className="text-caption text-danger-ink">{photoError}</p>}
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
                    {request ? "Save Changes" : "Send Request"}
                </button>
            </div>
        </form>
    );
}
