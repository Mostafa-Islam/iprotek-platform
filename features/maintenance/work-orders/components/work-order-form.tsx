"use client";
/**
 * File: features/maintenance/work-orders/components/work-order-form.tsx
 * Purpose: Add / Edit Work Order form (one form for both). Follows the company's work-order settings:
 *          disabled fields are hidden, required ones get a red * and are checked (same rule as the API).
 *          Sections: Details (title, description, category, priority, due date),
 *          Location (core LocationPicker + asset picker filtered by building — picking an asset fills
 *          its level / unit), Requester (a resident of the building or a typed name),
 *          Assignees (active staff, filter by skill), Vendor (external contractor, by the "vendor" setting —
 *          vendors offering the chosen category come first; may replace or join the staff).
 *          All lists come from GET /work-orders/form-options (already limited to the user's scope).
 *          Pass "fromRequest" to CONVERT a work request: the form starts with the request's data and
 *          saving calls the convert action (one transaction on the API; only once).
 *          Pass "convert" for any other source (a DLP defect, Step 36): start values + the action that creates AND links.
 */
import { useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ClipboardList, Loader2, MapPin, Truck, UserRound, Users } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import FormSection from "@/components/ui/form/form-section";
import LocationPicker, { type LocationValue } from "@/features/locations/components/location-picker";
import type { WorkOrderSettings } from "@/features/settings/schema";
import { STAFF_SKILLS } from "@/features/staff/types";
import { avatarColor, initials } from "@/lib/format";
import { cn } from "@/lib/utils";
import { convertWorkRequest } from "../../work-requests/actions";
import { createWorkOrder, updateWorkOrder } from "../actions";
import { emptyWorkOrderValues, toWorkOrderFormValues, toWorkOrderPayload, type WorkOrderPayload, type WorkOrderPreset } from "../payload";
import { buildWorkOrderSchema, type WorkOrderFormValues } from "../schema";
import { WO_PRIORITY_OPTIONS } from "../tones";
import type { WorkOrder, WorkOrderFormOptions } from "../types";

type WorkOrderFormProps = {
    options: WorkOrderFormOptions;
    workOrder?: WorkOrder;      // given → Edit mode
    preset?: WorkOrderPreset;   // Add from the asset page → place + asset pre-filled
    fromRequest?: { id: string; values: WorkOrderFormValues }; // Convert a work request
    // Convert something else (a DLP defect): start values + the Server Action that creates AND links the work order
    convert?: { values: WorkOrderFormValues; submit: (payload: WorkOrderPayload) => Promise<{ ok: true; data: { woNumber: string } } | { ok: false; error: string }> };
    onCancel: () => void;
    onSaved: (values: WorkOrderFormValues, woNumber?: string) => void; // woNumber only after creating
};

type FieldKey = keyof WorkOrderSettings["fields"];

export default function WorkOrderForm({ options, workOrder, preset, fromRequest, convert, onCancel, onSaved }: WorkOrderFormProps) {
    const { settings } = options;
    // The schema follows the settings (required fields)
    const schema = useMemo(() => buildWorkOrderSchema(settings), [settings]);
    const [skill, setSkill] = useState("");

    const {
        register,
        control,
        handleSubmit,
        setValue,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<WorkOrderFormValues>({
        resolver: zodResolver(schema),
        mode: "onTouched",
        defaultValues: workOrder ? toWorkOrderFormValues(workOrder) : (fromRequest?.values ?? convert?.values ?? emptyWorkOrderValues(preset)),
    });

    // Field visibility / required mark from the settings
    const shown = (k: FieldKey) => settings.fields[k] !== "disabled";
    const required = (k: FieldKey) => settings.fields[k] === "required";

    // Live values: place (picker + asset list), requester switch
    const [buildingId, levelId, unitId, assetId, requesterType] = useWatch({ control, name: ["buildingId", "levelId", "unitId", "assetId", "requesterType"] });
    const buildingAssets = options.assets.filter((a) => a.buildingId === buildingId);
    const buildingResidents = options.residents.filter((r) => r.buildingId === buildingId);

    // Picker change: new building → asset and requester must be chosen again
    const setPlace = (next: LocationValue) => {
        if (next.buildingId !== buildingId) {
            setValue("assetId", "");
            setValue("requesterResidentId", "");
        }
        setValue("buildingId", next.buildingId, { shouldValidate: true, shouldDirty: true });
        setValue("levelId", next.levelId, { shouldDirty: true });
        setValue("unitId", next.unitId, { shouldDirty: true });
    };

    // Picking an asset fills its level / unit
    const pickAsset = (assetId: string) => {
        setValue("assetId", assetId, { shouldValidate: true, shouldDirty: true });
        const asset = options.assets.find((a) => a.id === assetId);
        if (asset) {
            setValue("levelId", asset.levelId ?? "");
            setValue("unitId", asset.unitId ?? "");
        }
    };

    // Vendors: ACTIVE ones (+ the current one when editing, even if inactive now); those offering the category first
    const categoryId = useWatch({ control, name: "categoryId" });
    const currentVendor = workOrder?.vendor;
    const offers = (v: { serviceIds: string[] }) => !!categoryId && v.serviceIds.includes(categoryId);
    const vendorList = [...options.vendors, ...(currentVendor && !options.vendors.some((v) => v.id === currentVendor.id) ? [{ ...currentVendor, serviceIds: [] }] : [])]
        .sort((a, b) => Number(offers(b)) - Number(offers(a)) || a.name.localeCompare(b.name))
        .map((v) => ({ ...v, match: offers(v) }));

    // Assignees list: active staff, filtered by skill (already chosen people always stay visible)
    const assigneeIds = useWatch({ control, name: "assigneeIds" });
    const staffList = options.staff.filter((s) => !skill || s.skills.includes(skill) || assigneeIds.includes(s.id));

    // Save (create or update); API errors (e.g. "Due date is required") go to the footer
    const onSubmit = async (values: WorkOrderFormValues) => {
        const payload = toWorkOrderPayload(values, settings);
        if (workOrder) {
            const result = await updateWorkOrder(workOrder.id, payload);
            if (!result.ok) return setError("root", { message: result.error });
            return onSaved(values);
        }
        // Convert → the API creates the work order AND links the request
        const result = fromRequest ? await convertWorkRequest(fromRequest.id, payload) : convert ? await convert.submit(payload) : await createWorkOrder(payload);
        if (!result.ok) return setError("root", { message: result.error });
        onSaved(values, result.data.woNumber);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex max-h-[calc(90vh-80px)] flex-col">
            <div className="flex-1 space-y-8 overflow-y-auto p-6">
                {/* ---------- Details ---------- */}
                <FormSection icon={ClipboardList} title="Work Order Details">
                    <div className="grid gap-4 sm:grid-cols-3">
                        <Field label="Work Order No." htmlFor="woNumber" hint={workOrder ? undefined : "Given automatically when saved"}>
                            <input id="woNumber" value={workOrder?.woNumber ?? "Auto-generated"} readOnly className={cn(inputClass, "h-10 cursor-not-allowed bg-bg font-mono text-ink-3")} />
                        </Field>
                        <Field label="Title" htmlFor="title" required error={errors.title?.message} className="sm:col-span-2">
                            <input id="title" {...register("title")} aria-invalid={!!errors.title} placeholder="e.g. AC not cooling in U-0301" className={cn(inputClass, "h-10")} />
                        </Field>
                    </div>

                    {shown("description") && (
                        <Field label="Description" htmlFor="description" required={required("description")} error={errors.description?.message}>
                            <textarea id="description" rows={3} {...register("description")} aria-invalid={!!errors.description} placeholder="What is the problem / what needs to be done" className={cn(inputClass, "py-2")} />
                        </Field>
                    )}

                    <div className="grid gap-4 sm:grid-cols-3">
                        {shown("category") && (
                            <Field label="Category" htmlFor="categoryId" required={required("category")} error={errors.categoryId?.message}>
                                <select id="categoryId" {...register("categoryId")} aria-invalid={!!errors.categoryId} className={cn(inputClass, "h-10")}>
                                    <option value="">No category</option>
                                    {options.categories.map((c) => (
                                        <option key={c.id} value={c.id}>
                                            {c.name}
                                        </option>
                                    ))}
                                </select>
                            </Field>
                        )}
                        {shown("priority") && (
                            <Field label="Priority" htmlFor="priority" required={required("priority")} error={errors.priority?.message}>
                                <select id="priority" {...register("priority")} aria-invalid={!!errors.priority} className={cn(inputClass, "h-10")}>
                                    <option value="">No priority</option>
                                    {WO_PRIORITY_OPTIONS.map((p) => (
                                        <option key={p.value} value={p.value}>
                                            {p.label}
                                        </option>
                                    ))}
                                </select>
                            </Field>
                        )}
                        {shown("dueDate") && (
                            <Field label="Due Date" htmlFor="dueDate" required={required("dueDate")} error={errors.dueDate?.message}>
                                <input id="dueDate" type="date" {...register("dueDate")} aria-invalid={!!errors.dueDate} className={cn(inputClass, "h-10")} />
                            </Field>
                        )}
                    </div>
                </FormSection>

                {/* ---------- Location + asset ---------- */}
                <FormSection icon={MapPin} title="Location">
                    <LocationPicker
                        buildings={options.buildings}
                        levels={options.levels}
                        units={options.units}
                        value={{ buildingId, levelId, unitId }}
                        onChange={setPlace}
                        errors={{ buildingId: errors.buildingId?.message }}
                        allowAreas
                    />
                    {shown("asset") && (
                        <Field label="Asset" htmlFor="assetId" required={required("asset")} error={errors.assetId?.message} hint={buildingId ? "Picking an asset fills its level and unit" : "Select a building first"}>
                            <select
                                id="assetId"
                                value={assetId}
                                onChange={(e) => pickAsset(e.target.value)}
                                aria-invalid={!!errors.assetId}
                                className={cn(inputClass, "h-10")}
                            >
                                <option value="">No asset</option>
                                {buildingAssets.map((a) => (
                                    <option key={a.id} value={a.id}>
                                        {a.assetCode} — {a.name}
                                    </option>
                                ))}
                            </select>
                        </Field>
                    )}
                </FormSection>

                {/* ---------- Requester ---------- */}
                {shown("requester") && (
                    <FormSection icon={UserRound} title="Requester">
                        <div className="flex gap-2">
                            {(["resident", "name"] as const).map((t) => (
                                <label key={t} className={cn("inline-flex h-9 cursor-pointer items-center gap-2 rounded-control border px-3 text-small font-medium", requesterType === t ? "border-primary-500 bg-primary-50 text-primary-700" : "border-border text-ink-2")}>
                                    <input type="radio" value={t} {...register("requesterType")} className="sr-only" />
                                    {t === "resident" ? "A resident" : "Other (type a name)"}
                                </label>
                            ))}
                        </div>
                        {requesterType === "resident" ? (
                            <Field label="Resident" htmlFor="requesterResidentId" required={required("requester")} error={errors.requesterResidentId?.message} hint={buildingId ? "Active residents of the building" : "Select a building first"}>
                                <select id="requesterResidentId" {...register("requesterResidentId")} aria-invalid={!!errors.requesterResidentId} className={cn(inputClass, "h-10")}>
                                    <option value="">No requester</option>
                                    {buildingResidents.map((r) => (
                                        <option key={r.id} value={r.id}>
                                            {r.name} ({r.unitNumber})
                                        </option>
                                    ))}
                                </select>
                            </Field>
                        ) : (
                            <Field label="Requester name" htmlFor="requesterName" required={required("requester")} error={errors.requesterName?.message}>
                                <input id="requesterName" {...register("requesterName")} aria-invalid={!!errors.requesterName} placeholder="e.g. Security desk" className={cn(inputClass, "h-10")} />
                            </Field>
                        )}
                    </FormSection>
                )}

                {/* ---------- Assignees ---------- */}
                <FormSection icon={Users} title="Assignees">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-small text-ink-3">
                            {settings.autoAssignCreator && options.myStaffId && !workOrder ? "You are added automatically (work-order settings)." : "Active staff who will do the work."}
                        </p>
                        <select aria-label="Filter by skill" value={skill} onChange={(e) => setSkill(e.target.value)} className={cn(inputClass, "h-9 w-auto min-w-40")}>
                            <option value="">All skills</option>
                            {STAFF_SKILLS.map((s) => (
                                <option key={s} value={s}>
                                    {s}
                                </option>
                            ))}
                        </select>
                    </div>
                    <Controller
                        control={control}
                        name="assigneeIds"
                        render={({ field }) => (
                            <div className="grid max-h-56 gap-1 overflow-y-auto rounded-control border border-border p-2 sm:grid-cols-2">
                                {staffList.map((s) => (
                                    <label key={s.id} className="flex items-center gap-2 rounded px-2 py-1.5 text-small hover:bg-primary-50">
                                        <input
                                            type="checkbox"
                                            className="size-4 accent-primary-600"
                                            checked={field.value.includes(s.id)}
                                            onChange={(e) => field.onChange(e.target.checked ? [...field.value, s.id] : field.value.filter((id) => id !== s.id))}
                                        />
                                        <span className={cn("grid size-6 shrink-0 place-items-center rounded-full text-[10px] font-semibold text-white", avatarColor(s.name))}>{initials(s.name)}</span>
                                        <span className="min-w-0">
                                            <span className="block truncate font-medium text-ink">
                                                {s.name}
                                                {s.id === options.myStaffId && " (you)"}
                                            </span>
                                            <span className="block truncate text-caption text-ink-3">
                                                {s.jobTitle} • {s.skills.join(", ") || "No skills"}
                                            </span>
                                        </span>
                                    </label>
                                ))}
                                {staffList.length === 0 && <p className="p-2 text-small text-ink-3">No active staff with this skill.</p>}
                            </div>
                        )}
                    />
                    {errors.assigneeIds && <p className="text-caption text-danger-ink">{errors.assigneeIds.message}</p>}
                </FormSection>

                {/* ---------- Vendor (external contractor) ---------- */}
                {shown("vendor") && (
                    <FormSection icon={Truck} title="Vendor">
                        <Field
                            label="Vendor"
                            htmlFor="vendorId"
                            required={required("vendor")}
                            error={errors.vendorId?.message}
                            hint="An outside contractor doing the work — with or instead of your staff"
                        >
                            <select id="vendorId" {...register("vendorId")} aria-invalid={!!errors.vendorId} className={cn(inputClass, "h-10")}>
                                <option value="">No vendor</option>
                                {vendorList.map((v) => (
                                    <option key={v.id} value={v.id}>
                                        {v.name} ({v.vendorCode}){v.match ? " — offers this category" : ""}
                                    </option>
                                ))}
                            </select>
                        </Field>
                    </FormSection>
                )}
            </div>

            {/* ---------- Footer ---------- */}
            <div className="flex items-center justify-end gap-2 border-t border-border bg-bg/60 px-6 py-4">
                {/* API error, e.g. "AST-00012 is not in this building" */}
                {errors.root && <p role="alert" className="me-auto text-small font-medium text-danger">{errors.root.message}</p>}

                <button type="button" onClick={onCancel} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                    Cancel
                </button>
                <button type="submit" disabled={isSubmitting} className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60">
                    {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                    {workOrder ? "Save Changes" : fromRequest || convert ? "Create & Link Work Order" : "Create Work Order"}
                </button>
            </div>
        </form>
    );
}
