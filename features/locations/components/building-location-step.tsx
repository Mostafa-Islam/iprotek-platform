"use client";
/**
 * File: features/locations/components/building-location-step.tsx
 * Purpose: Step 2 of "Add Building" — Qatar National Address (Zone / Street / Building No.),
 * city, address line and optional GPS, with a live preview of the blue address plate.
 * Also used by "Edit Building" (edit prop): shows a hint under Street No. and hides the
 * address line (the API doesn't save it yet).
 */
import { useFormContext, useWatch } from "react-hook-form";
import { LocateFixed } from "lucide-react";
import Field, { inputClass } from "@/components/ui/form/field";
import { cn } from "@/lib/utils";
import { QATAR_CITIES, type BuildingStepsInput } from "../schema";

// Empty input → undefined (for optional numbers like GPS)
const optionalNumber = (v: string) => (v === "" ? undefined : Number(v));

type BuildingLocationStepProps = { edit?: boolean }; // true = Edit Building form

export default function BuildingLocationStep({ edit = false }: BuildingLocationStepProps) {
    // Get the form from the parent <FormProvider> (Add or Edit form)
    const {
        register,
        control,
        setValue,
        formState: { errors },
    } = useFormContext<BuildingStepsInput>();
    const e = errors.location;

    // Live values for the plate preview
    const [zone, street, buildingNo] = useWatch({ control, name: ["location.zone", "location.street", "location.buildingNo"] });
    const show = (n?: number) => (Number.isFinite(n) ? n : "—");

    // Fill GPS from the browser (asks the user for permission)
    const useMyLocation = () => {
        navigator.geolocation?.getCurrentPosition((pos) => {
            setValue("location.lat", Number(pos.coords.latitude.toFixed(6)), { shouldValidate: true });
            setValue("location.lng", Number(pos.coords.longitude.toFixed(6)), { shouldValidate: true });
        });
    };

    return (
        <>
            <div>
                <h3 className="text-h3 font-semibold">Location</h3>
                <p className="text-small text-ink-2">Qatar National Address of the building</p>
            </div>

            {/* ---------- Blue address plate preview (like the plates on Qatar buildings) ---------- */}
            <div className="flex justify-center">
                <div className="grid w-full max-w-sm grid-cols-3 overflow-hidden rounded-control border-2 border-white bg-[#1f4fa3] text-center text-white shadow-card ring-1 ring-[#1f4fa3]">
                    {[
                        ["Building", "مبنى", buildingNo],
                        ["Street", "شارع", street],
                        ["Zone", "منطقة", zone],
                    ].map(([en, ar, value]) => (
                        <div key={en as string} className="border-e border-white/40 px-2 py-2 last:border-0">
                            <p className="text-[22px] leading-tight font-bold tabular-nums">{show(value as number | undefined)}</p>
                            <p className="text-caption opacity-90">
                                {en as string} · {ar as string}
                            </p>
                        </div>
                    ))}
                </div>
            </div>

            {/* ---------- Zone / Street / Building numbers ---------- */}
            <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Zone No." htmlFor="zone" required error={e?.zone?.message}>
                    <input id="zone" type="number" {...register("location.zone", { valueAsNumber: true })} aria-invalid={!!e?.zone} placeholder="66" className={cn(inputClass, "h-10")} />
                </Field>
                {/* On Edit, old buildings may have a street name instead of a number → the field starts empty */}
                <Field
                    label="Street No."
                    htmlFor="street"
                    required
                    error={e?.street?.message}
                    hint={edit ? "Enter the street number from the Qatar National Address plate" : undefined}
                >
                    <input id="street" type="number" {...register("location.street", { valueAsNumber: true })} aria-invalid={!!e?.street} placeholder="840" className={cn(inputClass, "h-10")} />
                </Field>
                <Field label="Building No." htmlFor="buildingNo" required error={e?.buildingNo?.message}>
                    <input id="buildingNo" type="number" {...register("location.buildingNo", { valueAsNumber: true })} aria-invalid={!!e?.buildingNo} placeholder="12" className={cn(inputClass, "h-10")} />
                </Field>
            </div>

            {/* ---------- City ---------- */}
            <Field label="City / Municipality" htmlFor="city" required error={e?.city?.message}>
                <select id="city" {...register("location.city")} aria-invalid={!!e?.city} defaultValue="" className={cn(inputClass, "h-10")}>
                    <option value="" disabled>
                        Select city
                    </option>
                    {QATAR_CITIES.map((c) => (
                        <option key={c} value={c}>
                            {c}
                        </option>
                    ))}
                </select>
            </Field>

            {/* ---------- Address line (Add only: the API doesn't save it yet) ---------- */}
            {!edit && (
                <Field label="Address Details" htmlFor="address" hint="Area name, landmark…" error={e?.address?.message}>
                    <input id="address" {...register("location.address")} placeholder="e.g. Porto Arabia, The Pearl" className={cn(inputClass, "h-10")} />
                </Field>
            )}

            {/* ---------- GPS (optional) ---------- */}
            <div className="grid items-end gap-4 sm:grid-cols-[1fr_1fr_auto]">
                <Field label="Latitude" htmlFor="lat" error={e?.lat?.message}>
                    <input id="lat" type="number" step="any" {...register("location.lat", { setValueAs: optionalNumber })} placeholder="25.3712" className={cn(inputClass, "h-10")} />
                </Field>
                <Field label="Longitude" htmlFor="lng" error={e?.lng?.message}>
                    <input id="lng" type="number" step="any" {...register("location.lng", { setValueAs: optionalNumber })} placeholder="51.5521" className={cn(inputClass, "h-10")} />
                </Field>
                <button type="button" onClick={useMyLocation} className="inline-flex h-10 items-center gap-2 rounded-control border border-border bg-surface px-4 font-medium text-ink-2 hover:bg-primary-50">
                    <LocateFixed className="size-4" />
                    Use my location
                </button>
            </div>
        </>
    );
}