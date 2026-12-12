/**
 * File: features/history/components/history-timeline.tsx
 * Purpose: The history as a timeline grouped by month (company time zone), newest first. One row per event: icon
 *          and colour by type / kind (same meaning as the dashboard activity), title (link to the record), type,
 *          code, place (building history → the unit), who, completion date, status badge, cost and time.
 *          Date-only events (move-in / move-out, install date) show the date without a time.
 *          Server component: dates are formatted on the server with the company time zone.
 */
import Link from "next/link";
import Badge from "@/components/ui/badge";
import { formatDate, formatDateTime, formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { eventStyle, HISTORY_STATUS_LABEL, HISTORY_STATUS_TONE, HISTORY_TYPE_LABEL, KIND_LABEL } from "../labels";
import { groupByMonth } from "../params";
import type { HistoryEvent } from "../types";

type HistoryTimelineProps = { events: HistoryEvent[]; tz: string };

export default function HistoryTimeline({ events, tz }: HistoryTimelineProps) {
    return (
        <div className="space-y-6">
            {groupByMonth(events, tz).map((month) => (
                <section key={month.key} className="break-inside-avoid-page">
                    {/* ---------- Month header ---------- */}
                    <h3 className="mb-2 flex items-baseline gap-2 text-small font-semibold text-ink">
                        {month.label}
                        <span className="text-caption font-normal text-ink-3">
                            {month.events.length} event{month.events.length === 1 ? "" : "s"}
                        </span>
                    </h3>
                    <ol className="divide-y divide-border rounded-card border border-border bg-surface px-4 shadow-card">
                        {month.events.map((e) => (
                            <EventRow key={e.id} event={e} tz={tz} />
                        ))}
                    </ol>
                </section>
            ))}
        </div>
    );
}

// One event
function EventRow({ event: e, tz }: { event: HistoryEvent; tz: string }) {
    const { icon: Icon, tone } = eventStyle(e);
    const typeLabel = HISTORY_TYPE_LABEL[e.type];
    const kind = e.type === "work-order" || e.type === "ppm" || e.type === "work-request" ? null : KIND_LABEL[e.kind];

    return (
        <li className="flex items-start gap-3 py-3">
            {/* ---------- Icon ---------- */}
            <span className={cn("mt-0.5 grid size-8 shrink-0 place-items-center rounded-full", tone)} title={typeLabel}>
                <Icon className="size-4" aria-hidden />
                <span className="sr-only">{typeLabel}</span>
            </span>

            {/* ---------- What and where ---------- */}
            <div className="min-w-0 flex-1">
                <p className="text-small font-medium text-ink">
                    {e.href ? (
                        <Link href={e.href} className="hover:text-primary-600 hover:underline">
                            {e.title}
                        </Link>
                    ) : (
                        e.title
                    )}
                </p>
                <p className="mt-0.5 flex flex-wrap gap-x-2 gap-y-0.5 text-caption text-ink-3">
                    <span>
                        {typeLabel}
                        {kind && ` · ${kind}`}
                    </span>
                    {e.code && <span className="font-medium text-ink-2 tabular-nums">{e.code}</span>}
                    {e.place &&
                        (e.place.href ? (
                            <Link href={e.place.href} className="text-primary-600 hover:underline">
                                {e.place.label}
                            </Link>
                        ) : (
                            <span>{e.place.label}</span>
                        ))}
                    {e.who && <span>{e.who}</span>}
                    {e.endAt && <span>Completed {formatDate(e.endAt, tz)}</span>}
                </p>
            </div>

            {/* ---------- Status, cost, time ---------- */}
            <div className="flex shrink-0 flex-col items-end gap-1 text-end">
                {e.status && <Badge tone={HISTORY_STATUS_TONE[e.status] ?? "neutral"}>{HISTORY_STATUS_LABEL[e.status] ?? e.status}</Badge>}
                {e.cost !== null && e.cost !== undefined && e.cost !== 0 && <span className="text-caption font-medium text-ink-2 tabular-nums">{formatMoney(e.cost)}</span>}
                <time dateTime={e.at} className="text-caption whitespace-nowrap text-ink-3 tabular-nums">
                    {e.allDay ? formatDate(e.at, tz) : formatDateTime(e.at, tz)}
                </time>
            </div>
        </li>
    );
}
