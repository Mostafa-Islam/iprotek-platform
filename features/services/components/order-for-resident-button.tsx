"use client";
/**
 * File: features/services/components/order-for-resident-button.tsx
 * Purpose: "Order for a resident" (Step 43, service-requests.create): service, resident (only buildings where it is offered), date, one of
 *          the free times (asked from the API when the service or the date changes), notes; a car wash also the plate and the parking
 *          spot. Approved at once. "defaultOpen" = ?new=1 (dashboard quick action).
 */
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ConciergeBell } from "lucide-react";
import DialogFooter from "@/components/ui/dialog-footer";
import Field, { inputClass } from "@/components/ui/form/field";
import Modal from "@/components/ui/modal";
import { useAction } from "@/lib/use-action";
import { useOpenFromUrl } from "@/lib/use-open-from-url";
import { cn } from "@/lib/utils";
import { orderForResident, readSlots } from "../actions";
import { priceText } from "../tones";
import type { RequestFormOptions, Slot } from "../types";

export default function OrderForResidentButton({ options, today, defaultOpen }: { options: RequestFormOptions; today: string; defaultOpen?: boolean }) {
    const { open, show, close } = useOpenFromUrl(defaultOpen);
    return (
        <>
            <button type="button" onClick={show} className="inline-flex h-9 items-center gap-2 rounded-control bg-primary-600 px-4 font-medium text-white hover:bg-primary-700">
                <ConciergeBell className="size-4" /> Order for a resident
            </button>
            <Modal open={open} onClose={close} className="max-w-2xl" icon={ConciergeBell} title="Order for a resident" description="Approved at once — the resident sees it in My Services">
                {open && <OrderForm options={options} today={today} onClose={close} />}
            </Modal>
        </>
    );
}

function OrderForm({ options, today, onClose }: { options: RequestFormOptions; today: string; onClose: () => void }) {
    const router = useRouter();
    const [v, setV] = useState({ serviceId: "", residentId: "", date: today, start: "", notes: "", officeNotes: "", carPlate: "", parkingSpot: "" });
    const [slots, setSlots] = useState<Slot[] | null>(null); // null = not asked yet
    const [loading, startLoading] = useTransition();
    const { pending, error, run } = useAction();
    const set = (patch: Partial<typeof v>) => setV((x) => ({ ...x, ...patch }));

    const service = options.services.find((s) => s.id === v.serviceId);
    const residents = options.residents.filter((r) => !service?.buildingIds.length || service.buildingIds.includes(r.buildingId));
    const free = slots?.filter((s) => s.state === "free") ?? [];

    // A new service or date → its free times
    const load = (serviceId: string, date: string) => {
        set({ serviceId, date, start: "" });
        setSlots(null);
        if (serviceId && date) startLoading(async () => setSlots((await readSlots(serviceId, date))?.days[0]?.cells ?? []));
    };

    return (
        <form
            onSubmit={(e) => {
                e.preventDefault();
                run(
                    () => orderForResident({ ...v, notes: v.notes || null, officeNotes: v.officeNotes || null, carPlate: v.carPlate || null, parkingSpot: v.parkingSpot || null }),
                    (r) => router.push(`/service-requests/${r.id}`),
                );
            }}
            className="flex max-h-[calc(90vh-80px)] flex-col"
        >
            <div className="grid flex-1 gap-4 overflow-y-auto p-6 sm:grid-cols-2">
                <Field label="Service" htmlFor="serviceId" required>
                    <select id="serviceId" value={v.serviceId} onChange={(e) => (set({ residentId: "" }), load(e.target.value, v.date))} className={cn(inputClass, "h-10")}>
                        <option value="">Choose…</option>
                        {options.services.map((s) => (
                            <option key={s.id} value={s.id}>
                                {s.name} — {priceText(s.price)}
                            </option>
                        ))}
                    </select>
                </Field>
                <Field label="Resident" htmlFor="residentId" required>
                    <select id="residentId" value={v.residentId} disabled={!service} onChange={(e) => set({ residentId: e.target.value })} className={cn(inputClass, "h-10")}>
                        <option value="">Choose…</option>
                        {residents.map((r) => (
                            <option key={r.id} value={r.id}>
                                {r.unitNumber} — {r.name}
                            </option>
                        ))}
                    </select>
                </Field>
                <Field label="Date" htmlFor="date" required>
                    <input id="date" type="date" min={today} value={v.date} onChange={(e) => load(v.serviceId, e.target.value)} className={cn(inputClass, "h-10")} />
                </Field>
                <Field label="Time" htmlFor="start" required hint={loading ? "Looking for free times…" : slots && free.length === 0 ? "No free time this day — choose another date" : undefined}>
                    <select id="start" value={v.start} disabled={free.length === 0} onChange={(e) => set({ start: e.target.value })} className={cn(inputClass, "h-10")}>
                        <option value="">Choose…</option>
                        {free.map((s) => (
                            <option key={s.start} value={s.start}>
                                {s.start}–{s.end}
                            </option>
                        ))}
                    </select>
                </Field>
                {service?.category === "CAR_WASH" && (
                    <>
                        <Field label="Car plate" htmlFor="carPlate" required>
                            <input id="carPlate" value={v.carPlate} maxLength={20} onChange={(e) => set({ carPlate: e.target.value })} className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="Parking spot" htmlFor="parkingSpot" required>
                            <input id="parkingSpot" value={v.parkingSpot} maxLength={50} onChange={(e) => set({ parkingSpot: e.target.value })} className={cn(inputClass, "h-10")} />
                        </Field>
                    </>
                )}
                <Field label="Note" htmlFor="notes" hint="The resident sees it">
                    <input id="notes" value={v.notes} maxLength={1000} onChange={(e) => set({ notes: e.target.value })} className={cn(inputClass, "h-10")} />
                </Field>
                <Field label="Office notes" htmlFor="officeNotes" hint="Never shown to residents">
                    <input id="officeNotes" value={v.officeNotes} maxLength={1000} onChange={(e) => set({ officeNotes: e.target.value })} className={cn(inputClass, "h-10")} />
                </Field>
            </div>
            <DialogFooter label="Order" pending={pending} error={error} disabled={!v.serviceId || !v.residentId || !v.start} onClose={onClose} />
        </form>
    );
}
