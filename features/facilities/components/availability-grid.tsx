"use client";
/**
 * File: features/facilities/components/availability-grid.tsx
 * Purpose: Day / week availability grid of one facility (Step 37), from the API's cells (company time zone):
 *          free (places left on a shared facility) · full · closed (a closure) · past. Navigation by links (?from=&days=),
 *          so the page reloads the grid from the API. Office: each day also lists its bookings (who, unit, status).
 *          Residents: a free cell is a button → onPick (the booking dialog). Who booked is never sent to residents.
 */
import Link from "next/link";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import Badge from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { shiftDate, weekdayOf } from "../slots";
import { BOOKING_STATUS_LABEL, BOOKING_STATUS_TONE, CELL_CLASS, CELL_LABEL } from "../tones";
import type { Availability, AvailabilityDay, Cell } from "../types";
import { Tx, useTr } from "@/i18n/tx";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "Mon 14 Dec" (by hand — no locale formatting in components)
const dayLabel = (date: string) => {
    const [, m, d] = date.split("-").map(Number);
    return `${DAYS[weekdayOf(date)]} ${d} ${MONTHS[m - 1]}`;
};

// "Free" here means "not taken"; in the phrases it is the price
const cellText = (label: string) => <Tx>{label === "Free" ? "Free time" : label}</Tx>;

type AvailabilityGridProps = {
    availability: Availability;
    from: string;
    days: 1 | 7;
    baseHref: string; // the page's own URL (may already have a query, e.g. "?tab=availability"); ?from=&days= are added
    capacity: number;
    onPick?: (day: AvailabilityDay, index: number) => void; // residents: a free cell was clicked
};

export default function AvailabilityGrid({ availability, from, days, baseHref, capacity, onPick }: AvailabilityGridProps) {
    const tr = useTr();
    const today = availability.today;
    const href = (date: string, n: 1 | 7) => `${baseHref}${baseHref.includes("?") ? "&" : "?"}from=${date}&days=${n}`;
    const shared = capacity > 1;

    return (
        <div className="space-y-4">
            {/* ---------- Navigation + legend ---------- */}
            <div className="flex flex-wrap items-center gap-2">
                <Link href={href(shiftDate(from, -days), days)} aria-label={tr("Earlier")} className="grid size-9 place-items-center rounded-control border border-border bg-surface text-ink-2 hover:bg-bg">
                    <ChevronLeft className="size-4 rtl:rotate-180" />
                </Link>
                <Link href={href(today, days)} className="inline-flex h-9 items-center rounded-control border border-border bg-surface px-3 text-small font-medium text-ink-2 hover:bg-bg">
                    <Tx>Today</Tx>
                </Link>
                <Link href={href(shiftDate(from, days), days)} aria-label={tr("Later")} className="grid size-9 place-items-center rounded-control border border-border bg-surface text-ink-2 hover:bg-bg">
                    <ChevronRight className="size-4 rtl:rotate-180" />
                </Link>
                <p className="flex items-center gap-2 px-2 font-semibold text-ink">
                    <CalendarDays className="size-4 text-ink-3" />
                    <Tx>{days === 1 ? dayLabel(from) : `${dayLabel(from)} – ${dayLabel(shiftDate(from, 6))}`}</Tx>
                </p>
                <div className="ms-auto flex rounded-control border border-border p-0.5" role="group" aria-label={tr("Grid size")}>
                    {([1, 7] as const).map((n) => (
                        <Link
                            key={n}
                            href={href(from, n)}
                            aria-current={days === n ? "true" : undefined}
                            className={cn("rounded-[8px] px-3 py-1 text-small font-medium", days === n ? "bg-primary-600 text-white" : "text-ink-2 hover:bg-bg")}
                        >
                            <Tx>{n === 1 ? "Day" : "Week"}</Tx>
                        </Link>
                    ))}
                </div>
            </div>
            <ul className="flex flex-wrap gap-3 text-caption text-ink-3" aria-label={tr("Legend")}>
                {(["free", "full", "closed", "past"] as const).map((s) => (
                    <li key={s} className="flex items-center gap-1.5">
                        <span className={cn("size-3 rounded border", CELL_CLASS[s])} /> {cellText(CELL_LABEL[s])}
                    </li>
                ))}
                {shared && <li><Tx>· numbers = places left</Tx></li>}
            </ul>

            {/* ---------- Grid ---------- */}
            {days === 1 ? (
                <DayColumn day={availability.days[0]} shared={shared} onPick={onPick} wide />
            ) : (
                <div className="grid gap-3 overflow-x-auto sm:grid-cols-7">
                    {availability.days.map((d) => (
                        <div key={d.date} className="min-w-28">
                            <p className={cn("mb-2 text-center text-small font-semibold", d.date === today ? "text-primary-600" : "text-ink-2")}><Tx>{dayLabel(d.date)}</Tx></p>
                            <DayColumn day={d} shared={shared} onPick={onPick} />
                        </div>
                    ))}
                </div>
            )}

            {/* Closures in view */}
            {availability.closures.length > 0 && (
                <p className="text-caption text-ink-3">
                    <Tx>Closed in this period:</Tx> {availability.closures.map((c) => c.reason).join(" · ")}
                </p>
            )}
        </div>
    );
}

// The cells of one day (+ the office's bookings of that day)
function DayColumn({ day, shared, onPick, wide }: { day?: AvailabilityDay; shared: boolean; onPick?: AvailabilityGridProps["onPick"]; wide?: boolean }) {
    if (!day || day.cells.length === 0) return <p className="rounded-control border border-dashed border-border px-3 py-4 text-center text-small text-ink-3"><Tx>Closed all day</Tx></p>;
    return (
        <div className="space-y-3">
            <ul className={cn("grid gap-1.5", wide ? "grid-cols-2 sm:grid-cols-4 lg:grid-cols-6" : "grid-cols-1")}>
                {day.cells.map((c, i) => (
                    <li key={c.start}>
                        <CellBox cell={c} shared={shared} onClick={onPick && c.state === "free" ? () => onPick(day, i) : undefined} />
                    </li>
                ))}
            </ul>

            {/* Office: who booked that day */}
            {wide && day.bookings && (
                <div className="rounded-control border border-border">
                    <p className="border-b border-border px-3 py-2 text-small font-semibold text-ink"><Tx>Bookings this day ({day.bookings.length})</Tx></p>
                    {day.bookings.length === 0 ? (
                        <p className="px-3 py-3 text-small text-ink-3"><Tx>No bookings.</Tx></p>
                    ) : (
                        <ul className="divide-y divide-border">
                            {day.bookings.map((b) => (
                                <li key={b.id} className="flex flex-wrap items-center gap-3 px-3 py-2 text-small">
                                    <span className="w-28 font-semibold text-ink">
                                        {b.start}–{b.end === "00:00" ? "24:00" : b.end}
                                    </span>
                                    <Link href={`/bookings/${b.id}`} className="font-mono text-primary-600 hover:underline">
                                        {b.code}
                                    </Link>
                                    <span className="flex-1 text-ink-2">
                                        {b.residentName} · {b.unitNumber}
                                        {b.pax > 1 && <span className="text-ink-3"> <Tx>· {b.pax} people</Tx></span>}
                                    </span>
                                    <Badge tone={BOOKING_STATUS_TONE[b.status]} dot>
                                        {BOOKING_STATUS_LABEL[b.status]}
                                    </Badge>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}
        </div>
    );
}

// One cell: time + state (or places left); a button when it can be picked
function CellBox({ cell, shared, onClick }: { cell: Cell; shared: boolean; onClick?: () => void }) {
    const body = (
        <>
            <span className="font-semibold">
                {cell.start}–{cell.end}
            </span>
            <span className="block text-caption">{cellText(cell.state === "free" && shared ? `${cell.left} left` : CELL_LABEL[cell.state])}</span>
        </>
    );
    const cls = cn("block w-full rounded-control border px-2 py-1.5 text-start text-small", CELL_CLASS[cell.state]);
    return onClick ? (
        <button type="button" onClick={onClick} className={cn(cls, "cursor-pointer focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:outline-none")}>
            {body}
        </button>
    ) : (
        <div className={cls}>{body}</div>
    );
}
