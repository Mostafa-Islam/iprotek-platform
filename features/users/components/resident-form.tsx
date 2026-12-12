"use client";
/**
 * File: features/users/components/resident-form.tsx
 * Purpose: Add / Edit User (resident) form in 2 steps (left steps menu):
 *   1) User Type — 4 cards (Unit Owner, Unit Member, Master Tenant, Tenant Member)
 *   2) Details   — unit picker (building → level → unit, real units only), name, contact,
 *                  Qatar ID, tags, app member, move-in date, lease dates (tenants only)
 * Pass "resident" to edit (the type is locked, the form opens on step 2).
 * Pass "presetUnit" to add to one fixed unit (unit detail page).
 * The API checks the unit rules (one owner per unit, members need a primary…); its message
 * is shown in the footer.
 */
import { useState } from "react";
import { Controller, useForm, useWatch, type DefaultValues } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, ChevronLeft, ChevronRight, FileText, KeyRound, Loader2, UserPlus, UserRound, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import Switch from "@/components/ui/form/switch";
import TagInput from "@/components/ui/form/tag-input";
import { ID_TYPES, PHONE_CODES } from "@/config/qatar";
import type { LocationLists } from "@/features/locations/types";
import { cn } from "@/lib/utils";
import { createResident, updateResident } from "../actions";
import { emptyResidentValues, toResidentFormValues, toResidentPayload, type PresetUnit } from "../payload";
import { RESIDENT_STEP1_FIELDS, residentFormSchema, type ResidentFormValues } from "../schema";
import { RESIDENT_TYPE_INFO, RESIDENT_TYPES, TENANT_TYPES, type Resident, type ResidentType } from "../types";

// The two steps shown in the left menu
const STEPS = [
    { label: "User Type", icon: UserRound },
    { label: "Details", icon: FileText },
];

// Icon on each type card
const TYPE_ICON: Record<ResidentType, LucideIcon> = {
    owner: KeyRound,
    member: Users,
    master_tenant: FileText,
    tenant_member: UserPlus,
};

// Read-only look for locked fields
const lockedClass = "h-10 cursor-not-allowed bg-bg text-ink-3";

// Lists for the unit picker (type lives in core locations; re-exported for the users components).
// The picker here shows only real units (not common areas).
export type { LocationLists };

type ResidentFormProps = LocationLists & {
    resident?: Resident;        // given → Edit mode
    presetUnit?: PresetUnit;    // given → the unit is fixed (Add from the unit page)
    onCancel: () => void;
    onSaved: (values: ResidentFormValues) => void;
};

export default function ResidentForm({ buildings, levels, units, resident, presetUnit, onCancel, onSaved }: ResidentFormProps) {
    // Edit starts on "Details" (the type can't change)
    const [step, setStep] = useState(resident ? 1 : 0);

    // ---------- Form setup ----------
    const {
        register,
        control,
        handleSubmit,
        trigger,
        setValue,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<ResidentFormValues>({
        resolver: zodResolver(residentFormSchema),
        mode: "onTouched",
        defaultValues: (resident ? toResidentFormValues(resident) : emptyResidentValues(presetUnit)) as DefaultValues<ResidentFormValues>,
    });

    // Live values for the type cards, the cascading unit picker and the lease fields
    const [type, buildingId, levelId, unitId] = useWatch({ control, name: ["type", "buildingId", "levelId", "unitId"] });
    const isTenant = !!type && TENANT_TYPES.includes(type);

    // Stays (unit history, Step 31): a current resident moving to another unit gets a move date; a moved-out one
    // shows the day they left (editable)
    const moving = !!resident && resident.status !== "inactive" && !!unitId && unitId !== resident.unitId;
    const movedOut = resident?.status === "inactive";

    // Cascading lists: levels of the building, real units of the level
    const buildingLevels = levels.filter((l) => l.buildingId === buildingId).sort((a, b) => b.order - a.order);
    const levelUnits = units.filter((u) => u.levelId === levelId && u.category === "unit");

    // Names for the locked picker (preset unit)
    const preset = presetUnit && {
        building: buildings.find((b) => b.id === presetUnit.buildingId)?.name ?? "",
        level: levels.find((l) => l.id === presetUnit.levelId)?.name ?? "",
        unit: units.find((u) => u.id === presetUnit.unitId)?.code ?? "",
    };

    // "Next": a type must be chosen first
    const goNext = async () => {
        if (await trigger(RESIDENT_STEP1_FIELDS)) setStep(1);
    };

    // Save (create or update); API rule errors are shown in the footer
    const onSubmit = async (values: ResidentFormValues) => {
        const payload = toResidentPayload(values);
        const result = resident ? await updateResident(resident.id, payload) : await createResident(payload);
        if (!result.ok) {
            setError("root", { message: result.error });
            return;
        }
        onSaved(values);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex h-[min(700px,calc(90vh-80px))]">
            {/* ---------- Left: steps menu ---------- */}
            <nav className="hidden w-56 shrink-0 border-e border-border bg-bg/60 p-3 sm:block">
                {STEPS.map((s, i) => (
                    <button
                        key={s.label}
                        type="button"
                        // Edit: the type step is locked
                        disabled={!!resident && i === 0}
                        onClick={() => (i > step ? goNext() : setStep(i))}
                        className={cn(
                            "mb-1 flex w-full items-center gap-3 rounded-control px-3 py-2.5 text-start font-medium disabled:cursor-not-allowed",
                            step === i ? "bg-primary-100 text-primary-700" : "text-ink-2 hover:bg-primary-50"
                        )}
                    >
                        {i < step ? <Check className="size-4 text-success" /> : <s.icon className="size-4" />}
                        {s.label}
                    </button>
                ))}
            </nav>

            {/* ---------- Right: step content + footer ---------- */}
            <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex-1 space-y-5 overflow-y-auto p-6">
                    {/* ===== Step 1: choose the type ===== */}
                    {step === 0 && (
                        <>
                            <div>
                                <h3 className="text-h3 font-semibold">Choose User Type</h3>
                                <p className="text-small text-ink-2">Owners and master tenants are the primary account holders of a unit</p>
                            </div>

                            <div className="grid gap-3 sm:grid-cols-2">
                                {RESIDENT_TYPES.map((t) => {
                                    const Icon = TYPE_ICON[t];
                                    return (
                                        <label
                                            key={t}
                                            className={cn(
                                                "cursor-pointer rounded-card border p-4 transition-colors",
                                                type === t ? "border-primary-500 bg-primary-50 ring-3 ring-primary-100" : "border-border hover:border-primary-500"
                                            )}
                                        >
                                            <input type="radio" value={t} {...register("type")} className="sr-only" />
                                            <Icon className={cn("mb-2 size-5", type === t ? "text-primary-600" : "text-ink-3")} />
                                            <p className="font-semibold">{RESIDENT_TYPE_INFO[t].label}</p>
                                            <p className="text-caption text-ink-3">{RESIDENT_TYPE_INFO[t].description}</p>
                                        </label>
                                    );
                                })}
                            </div>
                            {errors.type && <p className="text-caption text-danger-ink">{errors.type.message}</p>}
                        </>
                    )}

                    {/* ===== Step 2: details ===== */}
                    {step === 1 && (
                        <>
                            <div>
                                <h3 className="text-h3 font-semibold">{type ? RESIDENT_TYPE_INFO[type].label : "User"} Details</h3>
                                <p className="text-small text-ink-2">
                                    {resident ? "The user type can't be changed" : "Where the user lives and how to reach them"}
                                </p>
                            </div>

                            {/* ---------- Unit picker (building → level → unit) ---------- */}
                            {preset ? (
                                // Fixed unit (Add from the unit page): shown, not editable
                                <div className="grid gap-4 sm:grid-cols-3">
                                    <Field label="Building" htmlFor="building">
                                        <input id="building" value={preset.building} readOnly className={cn(inputClass, lockedClass)} />
                                    </Field>
                                    <Field label="Level" htmlFor="level">
                                        <input id="level" value={preset.level} readOnly className={cn(inputClass, lockedClass)} />
                                    </Field>
                                    <Field label="Unit" htmlFor="unit">
                                        <input id="unit" value={preset.unit} readOnly className={cn(inputClass, lockedClass, "font-mono")} />
                                    </Field>
                                </div>
                            ) : (
                                <div className="grid gap-4 sm:grid-cols-3">
                                    {/* Building — changing it clears level and unit */}
                                    <Field label="Building" htmlFor="buildingId" required error={errors.buildingId?.message}>
                                        <select
                                            id="buildingId"
                                            {...register("buildingId", {
                                                onChange: () => {
                                                    setValue("levelId", "");
                                                    setValue("unitId", "");
                                                },
                                            })}
                                            aria-invalid={!!errors.buildingId}
                                            className={cn(inputClass, "h-10")}
                                        >
                                            <option value="">Select building</option>
                                            {buildings.map((b) => (
                                                <option key={b.id} value={b.id}>
                                                    {b.name}
                                                </option>
                                            ))}
                                        </select>
                                    </Field>

                                    {/* Level — changing it clears the unit (empty list until a building is chosen) */}
                                    <Field label="Level" htmlFor="levelId" required error={errors.levelId?.message}>
                                        <select
                                            id="levelId"
                                            {...register("levelId", { onChange: () => setValue("unitId", "") })}
                                            aria-invalid={!!errors.levelId}
                                            className={cn(inputClass, "h-10")}
                                        >
                                            <option value="">Select level</option>
                                            {buildingLevels.map((l) => (
                                                <option key={l.id} value={l.id}>
                                                    {l.name}
                                                </option>
                                            ))}
                                        </select>
                                    </Field>

                                    {/* Unit — real units only; occupied ones are marked */}
                                    <Field label="Unit" htmlFor="unitId" required error={errors.unitId?.message}>
                                        <select id="unitId" {...register("unitId")} aria-invalid={!!errors.unitId} className={cn(inputClass, "h-10")}>
                                            <option value="">Select unit</option>
                                            {levelUnits.map((u) => (
                                                <option key={u.id} value={u.id}>
                                                    {u.code ?? u.name}
                                                    {u.occupancy === "occupied" ? " (occupied)" : ""}
                                                </option>
                                            ))}
                                        </select>
                                    </Field>
                                </div>
                            )}

                            {/* ---------- Name + email ---------- */}
                            <div className="grid gap-4 sm:grid-cols-2">
                                <Field label="Name" htmlFor="name" required error={errors.name?.message}>
                                    <input id="name" {...register("name")} aria-invalid={!!errors.name} placeholder="Full name" className={cn(inputClass, "h-10")} />
                                </Field>
                                <Field label="Email" htmlFor="email" error={errors.email?.message}>
                                    <input id="email" type="email" {...register("email")} aria-invalid={!!errors.email} placeholder="name@mail.qa" className={cn(inputClass, "h-10")} />
                                </Field>
                            </div>

                            {/* ---------- Phone (country code + number) ---------- */}
                            <Field label="Phone No." htmlFor="phone" required error={errors.phone?.message}>
                                <div className="flex max-w-sm">
                                    <select {...register("phoneCode")} aria-label="Country code" className={cn(inputClass, "h-10 w-24 rounded-e-none border-e-0")}>
                                        {PHONE_CODES.map((c) => (
                                            <option key={c} value={c}>
                                                {c}
                                            </option>
                                        ))}
                                    </select>
                                    <input id="phone" inputMode="numeric" {...register("phone")} aria-invalid={!!errors.phone} placeholder="5512 3456" className={cn(inputClass, "h-10 rounded-s-none")} />
                                </div>
                            </Field>

                            {/* ---------- ID (QID = 11 digits) ---------- */}
                            <div className="grid gap-4 sm:grid-cols-2">
                                <Field label="ID Type" htmlFor="idType" error={errors.idType?.message}>
                                    <select id="idType" {...register("idType")} aria-invalid={!!errors.idType} className={cn(inputClass, "h-10")}>
                                        <option value="">Select ID type</option>
                                        {ID_TYPES.map((t) => (
                                            <option key={t} value={t}>
                                                {t}
                                            </option>
                                        ))}
                                    </select>
                                </Field>
                                <Field label="ID Number" htmlFor="idNumber" error={errors.idNumber?.message}>
                                    <input id="idNumber" {...register("idNumber")} aria-invalid={!!errors.idNumber} placeholder="e.g. 28463400123" className={cn(inputClass, "h-10")} />
                                </Field>
                            </div>

                            {/* ---------- Dates (lease only for tenants) ---------- */}
                            <div className="grid gap-4 sm:grid-cols-3">
                                <Field label="Move-in Date" htmlFor="moveInDate" error={errors.moveInDate?.message}>
                                    <input id="moveInDate" type="date" {...register("moveInDate")} className={cn(inputClass, "h-10")} />
                                </Field>
                                {isTenant && (
                                    <>
                                        <Field label="Lease Start" htmlFor="leaseStart" error={errors.leaseStart?.message}>
                                            <input id="leaseStart" type="date" {...register("leaseStart")} className={cn(inputClass, "h-10")} />
                                        </Field>
                                        <Field label="Lease End" htmlFor="leaseEnd" error={errors.leaseEnd?.message}>
                                            <input id="leaseEnd" type="date" {...register("leaseEnd")} aria-invalid={!!errors.leaseEnd} className={cn(inputClass, "h-10")} />
                                        </Field>
                                    </>
                                )}
                                {/* Move to another unit: closes the stay in the old unit and starts one here (also the new move-in date) */}
                                {moving && (
                                    <Field label="Move Date" htmlFor="moveDate" hint={`Leaves ${resident.unitNumber} and moves in here — empty = today`} error={errors.moveDate?.message}>
                                        <input id="moveDate" type="date" {...register("moveDate")} className={cn(inputClass, "h-10")} />
                                    </Field>
                                )}
                                {/* Moved out: the day they left (shown in the unit history) */}
                                {movedOut && (
                                    <Field label="Move-out Date" htmlFor="moveOutDate" hint="Not in the future, not before the move-in" error={errors.moveOutDate?.message}>
                                        <input id="moveOutDate" type="date" {...register("moveOutDate")} className={cn(inputClass, "h-10")} />
                                    </Field>
                                )}
                            </div>

                            {/* ---------- Tags ---------- */}
                            <Field label="Tags" htmlFor="tags" error={errors.tags?.message}>
                                <Controller control={control} name="tags" render={({ field }) => <TagInput id="tags" value={field.value ?? []} onChange={field.onChange} />} />
                            </Field>

                            {/* ---------- App member ("Members" tab) ---------- */}
                            <Controller
                                control={control}
                                name="appMember"
                                render={({ field }) => (
                                    <Switch
                                        checked={!!field.value}
                                        onChange={field.onChange}
                                        label="App member"
                                        description="The user has (or will get) the mobile app — shown in the Members tab"
                                    />
                                )}
                            />
                        </>
                    )}
                </div>

                {/* ---------- Footer ---------- */}
                <div className="flex items-center justify-between gap-2 border-t border-border bg-bg/60 px-6 py-4">
                    <button type="button" onClick={onCancel} className="h-10 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                        Cancel
                    </button>

                    {/* API rule error, e.g. "U-0301 already has a Unit Owner (Ali Haddad)" */}
                    {errors.root && (
                        <p role="alert" className="min-w-0 flex-1 text-end text-small text-danger">
                            {errors.root.message}
                        </p>
                    )}

                    <div className="flex gap-2">
                        {/* Previous (not in Edit: the type step is locked) */}
                        {step === 1 && !resident && (
                            <button key="prev" type="button" onClick={() => setStep(0)} className="inline-flex h-10 items-center gap-1.5 rounded-control border border-border bg-surface px-5 font-medium text-ink-2 hover:bg-bg">
                                <ChevronLeft className="size-4 rtl:rotate-180" />
                                Previous
                            </button>
                        )}

                        {/* Next, or Save / Create ("key" stops React reusing the same button) */}
                        {step === 0 ? (
                            <button key="next" type="button" onClick={goNext} className="inline-flex h-10 items-center gap-1.5 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700">
                                Next
                                <ChevronRight className="size-4 rtl:rotate-180" />
                            </button>
                        ) : (
                            <button
                                key="save"
                                type="submit"
                                disabled={isSubmitting}
                                className="inline-flex h-10 items-center gap-2 rounded-control bg-primary-600 px-5 font-medium text-white hover:bg-primary-700 disabled:opacity-60"
                            >
                                {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                                {resident ? "Save Changes" : "Create User"}
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </form>
    );
}
