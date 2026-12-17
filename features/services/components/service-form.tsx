"use client";
/**
 * File: features/services/components/service-form.tsx
 * Purpose: Add / Edit service (Step 43; pass "service" to edit): what it is, the price (empty = free), when it can be ordered (hours per
 *          weekday, length of a visit, how many at the same time), the rules, who may order and where. Changing it never touches
 *          requests already made. The API checks everything again.
 */
import { Controller, useFieldArray, useForm, useWatch, type Control } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Clock, ConciergeBell, Copy, MapPin, ScrollText } from "lucide-react";
import DialogFooter from "@/components/ui/dialog-footer";
import Field, { inputClass } from "@/components/ui/form/field";
import FormSection from "@/components/ui/form/form-section";
import Switch from "@/components/ui/form/switch";
import { cn } from "@/lib/utils";
import { saveService } from "../actions";
import { serviceFormSchema, toServicePayload, toServiceValues, type ServiceFormValues } from "../schema";
import { CATEGORY_OPTIONS, durationText, RESIDENT_TYPE_LABEL } from "../tones";
import { RESIDENT_TYPES, type Service, type ServiceFormOptions } from "../types";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const LENGTHS = [15, 30, 45, 60, 90, 120, 150, 180, 240, 300, 360, 480, 600, 720];
const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const TIMES = Array.from({ length: 97 }, (_, i) => clock(i * 15));

// The four number rules, as data
const NUMBERS = [
    { name: "capacity", label: "Orders at the same time", hint: "e.g. 2 teams = 2" },
    { name: "minNoticeHours", label: "Order at least … hours ahead" },
    { name: "maxAdvanceDays", label: "Order at most … days ahead" },
    { name: "cancelCutoffHours", label: "Residents cancel until … hours before" },
] as const;

export default function ServiceForm({ options, service, onClose }: { options: ServiceFormOptions; service?: Service; onClose: () => void }) {
    const {
        register,
        control,
        handleSubmit,
        getValues,
        setValue,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<ServiceFormValues>({ resolver: zodResolver(serviceFormSchema), mode: "onTouched", defaultValues: toServiceValues(service, options.allBuildings) });
    const { fields: days } = useFieldArray({ control, name: "hours" });
    const hours = useWatch({ control, name: "hours" });
    const everywhere = useWatch({ control, name: "everywhere" });

    const copySunday = () => {
        for (let i = 1; i < 7; i++) setValue(`hours.${i}`, { ...getValues("hours.0") }, { shouldValidate: true });
    };

    const onSubmit = async (v: ServiceFormValues) => {
        const result = await saveService(service?.id, toServicePayload(v));
        if (!result.ok) return setError("root", { message: result.error });
        onClose();
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex max-h-[calc(90vh-80px)] flex-col">
            <div className="flex-1 space-y-8 overflow-y-auto p-6">
                {/* ---------- Service ---------- */}
                <FormSection icon={ConciergeBell} title="Service">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Name" htmlFor="name" required error={errors.name?.message}>
                            <input id="name" {...register("name")} placeholder="e.g. Home cleaning" aria-invalid={!!errors.name} className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="Arabic name" htmlFor="nameAr" error={errors.nameAr?.message}>
                            <input id="nameAr" dir="rtl" {...register("nameAr")} className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="Category" htmlFor="category" hint="Car wash also asks for the plate and the parking spot">
                            <select id="category" {...register("category")} className={cn(inputClass, "h-10")}>
                                {CATEGORY_OPTIONS.map((c) => (
                                    <option key={c.value} value={c.value}>
                                        {c.label}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field label="Price (QAR)" htmlFor="price" error={errors.price?.message} hint="Empty = free. Recorded on the request — no online payment yet">
                            <input id="price" inputMode="decimal" {...register("price")} aria-invalid={!!errors.price} className={cn(inputClass, "h-10")} />
                        </Field>
                    </div>
                    <Field label="Description" htmlFor="description" error={errors.description?.message} hint="Shown to residents">
                        <textarea id="description" rows={3} {...register("description")} className={cn(inputClass, "py-2")} />
                    </Field>
                </FormSection>

                {/* ---------- When ---------- */}
                <FormSection icon={Clock} title="When (company time zone)">
                    <Field label="Length of one visit" htmlFor="durationMinutes" hint="A new time starts after each visit, from the opening time on">
                        <select id="durationMinutes" {...register("durationMinutes", { valueAsNumber: true })} className={cn(inputClass, "h-10 sm:w-60")}>
                            {LENGTHS.map((m) => (
                                <option key={m} value={m}>
                                    {durationText(m)}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <div className="space-y-2">
                        {days.map((d, i) => (
                            <div key={d.id} className="grid grid-cols-[100px_auto_1fr_1fr] items-center gap-3">
                                <span className="text-small font-medium text-ink">{WEEKDAYS[i]}</span>
                                <label className="flex items-center gap-2 text-small text-ink-2">
                                    <input type="checkbox" {...register(`hours.${i}.open`)} className="size-4 accent-primary-600" /> Open
                                </label>
                                {(["from", "to"] as const).map((side) => (
                                    <select key={side} aria-label={`${WEEKDAYS[i]} ${side === "from" ? "opens" : "closes"}`} {...register(`hours.${i}.${side}`)} disabled={!hours[i]?.open} className={cn(inputClass, "h-9")}>
                                        {(side === "from" ? TIMES.slice(0, -1) : TIMES.slice(1)).map((t) => (
                                            <option key={t}>{t}</option>
                                        ))}
                                    </select>
                                ))}
                            </div>
                        ))}
                        {(errors.hours?.root ?? errors.hours)?.message && <p className="text-small text-danger">{(errors.hours?.root ?? errors.hours)?.message}</p>}
                        <button type="button" onClick={copySunday} className="inline-flex h-8 items-center gap-2 rounded-control border border-border px-3 text-small font-medium text-ink-2 hover:bg-bg">
                            <Copy className="size-3.5" /> Copy Sunday to every day
                        </button>
                    </div>
                </FormSection>

                {/* ---------- Rules ---------- */}
                <FormSection icon={ScrollText} title="Rules">
                    <div className="grid gap-4 sm:grid-cols-2">
                        {NUMBERS.map((n) => (
                            <Field key={n.name} label={n.label} htmlFor={n.name} error={errors[n.name]?.message} hint={"hint" in n ? n.hint : undefined}>
                                <input id={n.name} type="number" {...register(n.name, { valueAsNumber: true })} aria-invalid={!!errors[n.name]} className={cn(inputClass, "h-10")} />
                            </Field>
                        ))}
                    </div>
                    <Controller control={control} name="requiresApproval" render={({ field }) => <Switch checked={field.value} onChange={field.onChange} label="Needs approval" description="Residents' orders wait for the office. Off = approved at once" />} />
                    <Field label="Who may order" required error={errors.allowedTypes?.message}>
                        <Chips control={control} name="allowedTypes" options={RESIDENT_TYPES.map((value) => ({ value, label: RESIDENT_TYPE_LABEL[value] }))} />
                    </Field>
                </FormSection>

                {/* ---------- Where ---------- */}
                <FormSection icon={MapPin} title="Where">
                    {options.allBuildings && <Controller control={control} name="everywhere" render={({ field }) => <Switch checked={field.value} onChange={field.onChange} label="In every building" description="Also buildings added later" />} />}
                    {!everywhere && (
                        <Field label="Buildings" required error={errors.buildingIds?.message}>
                            <Chips control={control} name="buildingIds" options={options.buildings.map((b) => ({ value: b.id, label: b.name }))} />
                        </Field>
                    )}
                    <Field label="Status" htmlFor="status" hint="Inactive = no new orders (existing ones stay)">
                        <select id="status" {...register("status")} className={cn(inputClass, "h-10 sm:w-60")}>
                            <option value="ACTIVE">Active</option>
                            <option value="INACTIVE">Inactive</option>
                        </select>
                    </Field>
                </FormSection>
            </div>
            <DialogFooter label={service ? "Save Changes" : "Add Service"} pending={isSubmitting} error={errors.root?.message} onClose={onClose} />
        </form>
    );
}

// Several choices as toggle chips
function Chips({ control, name, options }: { control: Control<ServiceFormValues>; name: "allowedTypes" | "buildingIds"; options: { value: string; label: string }[] }) {
    return (
        <Controller
            control={control}
            name={name}
            render={({ field }) => {
                const chosen: string[] = field.value;
                return (
                    <div className="flex flex-wrap gap-2">
                        {options.map((o) => {
                            const on = chosen.includes(o.value);
                            return (
                                <button
                                    key={o.value}
                                    type="button"
                                    aria-pressed={on}
                                    onClick={() => field.onChange(on ? chosen.filter((x) => x !== o.value) : [...chosen, o.value])}
                                    className={cn("inline-flex h-8 items-center gap-1 rounded-full border px-3 text-small font-medium", on ? "border-primary-500 bg-primary-50 text-primary-700" : "border-border bg-surface text-ink-2 hover:border-primary-500")}
                                >
                                    {on && <Check className="size-3.5" />}
                                    {o.label}
                                </button>
                            );
                        })}
                    </div>
                );
            }}
        />
    );
}
