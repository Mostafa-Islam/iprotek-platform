"use client";
/**
 * File: features/services/components/order-panel.tsx
 * Purpose: The resident orders a service (Step 43): a week of times (free / full / past), a free one opens the dialog — note, and for a car
 *          wash the plate and the parking spot; price and what happens next. The API checks again (409 when someone was faster → the
 *          times reload).
 */
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarCheck2, ChevronLeft, ChevronRight } from "lucide-react";
import DialogFooter from "@/components/ui/dialog-footer";
import Field, { inputClass } from "@/components/ui/form/field";
import Modal from "@/components/ui/modal";
import { formatDate } from "@/lib/format";
import { useAction } from "@/lib/use-action";
import { cn } from "@/lib/utils";
import { orderService } from "../actions";
import { priceText, shiftDate } from "../tones";
import type { OfferedService, Slot, Slots } from "../types";
import { Tx, useTr } from "@/i18n/tx";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const arrow = "grid size-9 place-items-center rounded-control border border-border bg-surface text-ink-2 hover:bg-bg aria-disabled:pointer-events-none aria-disabled:opacity-40";

type Pick = { date: string; slot: Slot };

export default function OrderPanel({ service, slots, canOrder }: { service: OfferedService; slots: Slots; canOrder: boolean }) {
    const tr = useTr();
    const [pick, setPick] = useState<Pick | null>(null);
    const from = slots.days[0].date;
    const href = (date: string) => `/order-service/${service.id}?from=${date}`;

    return (
        <>
            {/* ---------- Week ---------- */}
            <div className="mb-4 flex items-center gap-2">
                <Link href={href(shiftDate(from, -7))} aria-label={tr("Earlier")} aria-disabled={from <= slots.today} tabIndex={from <= slots.today ? -1 : undefined} className={arrow}>
                    <ChevronLeft className="size-4 rtl:rotate-180" />
                </Link>
                <Link href={href(shiftDate(from, 7))} aria-label={tr("Later")} aria-disabled={shiftDate(from, 7) > slots.lastDay} tabIndex={shiftDate(from, 7) > slots.lastDay ? -1 : undefined} className={arrow}>
                    <ChevronRight className="size-4 rtl:rotate-180" />
                </Link>
                <p className="ms-2 font-semibold text-ink">
                    <Tx>{formatDate(from)} – {formatDate(slots.days.at(-1)!.date)}</Tx>
                </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-7">
                {slots.days.map((d) => (
                    <section key={d.date} className="rounded-card border border-border bg-surface p-3">
                        <h2 className="mb-2 text-small font-semibold text-ink">
                            <Tx>{DAYS[new Date(`${d.date}T00:00:00Z`).getUTCDay()]} {formatDate(d.date)}</Tx>
                        </h2>
                        {d.cells.length === 0 || d.date > slots.lastDay ? (
                            <p className="text-caption text-ink-3"><Tx>{d.cells.length === 0 ? "Closed" : "Not open yet"}</Tx></p>
                        ) : (
                            <div className="grid grid-cols-3 gap-2 sm:grid-cols-2">
                                {d.cells.map((c) => (
                                    <button
                                        key={c.start}
                                        type="button"
                                        disabled={c.state !== "free" || !canOrder}
                                        onClick={() => setPick({ date: d.date, slot: c })}
                                        className={cn(
                                            "rounded-control border px-2 py-1.5 text-small font-medium tabular-nums",
                                            c.state === "free" ? "border-success-line bg-success-soft text-success-ink enabled:hover:border-success" : c.state === "full" ? "border-danger-line bg-danger-soft text-danger-ink" : "border-border bg-bg text-ink-3",
                                        )}
                                    >
                                        {c.start}
                                        {c.state === "full" && <span className="block text-caption"><Tx>Full</Tx></span>}
                                    </button>
                                ))}
                            </div>
                        )}
                    </section>
                ))}
            </div>

            <Modal open={!!pick} onClose={() => setPick(null)} className="max-w-lg" icon={CalendarCheck2} title={`Order ${service.name}`} description={pick ? `${formatDate(pick.date)}, ${pick.slot.start}–${pick.slot.end}` : undefined}>
                {pick && <OrderDialog service={service} pick={pick} onClose={() => setPick(null)} />}
            </Modal>
        </>
    );
}

function OrderDialog({ service, pick, onClose }: { service: OfferedService; pick: Pick; onClose: () => void }) {
    const router = useRouter();
    const [v, setV] = useState({ notes: "", carPlate: "", parkingSpot: "" });
    const { pending, error, run } = useAction();
    const car = service.category === "CAR_WASH";

    const submit = () =>
        run(
            async () => {
                const result = await orderService({ serviceId: service.id, date: pick.date, start: pick.slot.start, notes: v.notes.trim() || null, carPlate: v.carPlate.trim() || null, parkingSpot: v.parkingSpot.trim() || null });
                if (!result.ok) router.refresh(); // someone may have taken the time: new times behind the message
                return result;
            },
            (r) => router.push(`/my-services?sent=${r.code}`),
        );

    return (
        <form
            onSubmit={(e) => {
                e.preventDefault();
                submit();
            }}
        >
            <div className="space-y-4 p-6">
                {car && (
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Car plate" htmlFor="carPlate" required>
                            <input id="carPlate" value={v.carPlate} maxLength={20} onChange={(e) => setV({ ...v, carPlate: e.target.value })} className={cn(inputClass, "h-10")} />
                        </Field>
                        <Field label="Parking spot" htmlFor="parkingSpot" required>
                            <input id="parkingSpot" value={v.parkingSpot} maxLength={50} placeholder="e.g. B1-14" onChange={(e) => setV({ ...v, parkingSpot: e.target.value })} className={cn(inputClass, "h-10")} />
                        </Field>
                    </div>
                )}
                <Field label="Note" htmlFor="notes" hint="Optional — anything the team should know">
                    <textarea id="notes" rows={3} value={v.notes} maxLength={1000} onChange={(e) => setV({ ...v, notes: e.target.value })} className={cn(inputClass, "py-2")} />
                </Field>
                <ul className="space-y-1 rounded-control bg-bg px-4 py-3 text-caption text-ink-2">
                    <li><Tx>• Price: {priceText(service.price)}{service.price !== null && " — the office puts it on your bill"}</Tx></li>
                    {service.requiresApproval && <li><Tx>• The office confirms your order — you see it in My Services.</Tx></li>}
                    <li><Tx>• You can cancel up to {service.cancelCutoffHours} hour(s) before the start.</Tx></li>
                </ul>
            </div>
            <DialogFooter label={service.requiresApproval ? "Send order" : "Order"} pending={pending} error={error} disabled={car && (!v.carPlate.trim() || !v.parkingSpot.trim())} onClose={onClose} />
        </form>
    );
}
