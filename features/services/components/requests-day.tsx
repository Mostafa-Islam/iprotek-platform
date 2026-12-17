/**
 * File: features/services/components/requests-day.tsx
 * Purpose: The calendar of one day (Step 43, /service-requests?day=YYYY-MM-DD): previous / next day, and the day's service requests under
 *          their start time, with who does them. Rejected and cancelled ones are left out. Server component.
 */
import Link from "next/link";
import { ChevronLeft, ChevronRight, ConciergeBell } from "lucide-react";
import Badge from "@/components/ui/badge";
import EmptyState from "@/components/ui/empty-state";
import { formatDate, formatTime } from "@/lib/format";
import { CATEGORY_ICON, REQUEST_STATUS_LABEL, REQUEST_STATUS_TONE, shiftDate } from "../tones";
import type { ServiceRequest } from "../types";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const button = "grid size-9 place-items-center rounded-control border border-border bg-surface text-ink-2 hover:bg-bg";

export default function RequestsDay({ day, today, rows, tz }: { day: string; today: string; rows: ServiceRequest[]; tz: string }) {
    const shown = rows.filter((r) => r.status !== "REJECTED" && r.status !== "CANCELLED");
    const times = [...new Set(shown.map((r) => formatTime(r.startsAt, tz)))].sort();

    return (
        <>
            {/* ---------- Day ---------- */}
            <div className="mb-4 flex flex-wrap items-center gap-2">
                <Link href={`/service-requests?day=${shiftDate(day, -1)}`} aria-label="Previous day" className={button}>
                    <ChevronLeft className="size-4 rtl:rotate-180" />
                </Link>
                <Link href={`/service-requests?day=${shiftDate(day, 1)}`} aria-label="Next day" className={button}>
                    <ChevronRight className="size-4 rtl:rotate-180" />
                </Link>
                <p className="ms-2 text-h3 font-semibold text-ink">
                    {WEEKDAYS[new Date(`${day}T00:00:00Z`).getUTCDay()]}, {formatDate(day)}
                </p>
                {day !== today && (
                    <Link href={`/service-requests?day=${today}`} className="ms-2 text-small font-medium text-primary-600 hover:underline">
                        Today
                    </Link>
                )}
                <span className="ms-auto text-small text-ink-3">{shown.length} visit(s)</span>
            </div>

            {shown.length === 0 ? (
                <EmptyState icon={ConciergeBell} title="No visits this day" description="Use the arrows to look at another day." />
            ) : (
                <ol className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
                    {times.map((time) => (
                        <li key={time} className="grid grid-cols-[72px_1fr] border-b border-border last:border-b-0">
                            <p className="bg-bg px-4 py-4 font-semibold tabular-nums text-ink">{time}</p>
                            <ul className="grid gap-3 p-3 md:grid-cols-2 xl:grid-cols-3">
                                {shown
                                    .filter((r) => formatTime(r.startsAt, tz) === time)
                                    .map((r) => {
                                        const Icon = CATEGORY_ICON[r.category];
                                        return (
                                            <li key={r.id}>
                                                <Link href={`/service-requests/${r.id}`} className="block space-y-1 rounded-control border border-border px-4 py-3 hover:border-primary-500">
                                                    <span className="flex items-center justify-between gap-2">
                                                        <span className="flex items-center gap-2 font-medium text-ink">
                                                            <Icon className="size-4 text-ink-3" aria-hidden /> {r.serviceName}
                                                        </span>
                                                        <span className="text-caption text-ink-3 tabular-nums">until {formatTime(r.endsAt, tz)}</span>
                                                    </span>
                                                    <span className="block text-small text-ink-2">
                                                        {r.residentName} · {r.unitNumber} · {r.buildingName}
                                                    </span>
                                                    <span className="flex flex-wrap items-center gap-2 pt-1">
                                                        <Badge tone={REQUEST_STATUS_TONE[r.status]} dot>
                                                            {REQUEST_STATUS_LABEL[r.status]}
                                                        </Badge>
                                                        <span className="text-caption text-ink-3">{r.assigneeName ?? "Nobody assigned"}</span>
                                                    </span>
                                                </Link>
                                            </li>
                                        );
                                    })}
                            </ul>
                        </li>
                    ))}
                </ol>
            )}
        </>
    );
}
