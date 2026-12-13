/**
 * File: features/facilities/components/booking-view-tabs.tsx
 * Purpose: Quick views of the Bookings page as links (?view=…) with the API's counts: To approve · Today · Next 14 days ·
 *          Closure clashes · Ended (mark the outcome) · All. Other URL filters (facility) are kept. Server component.
 */
import Link from "next/link";
import { cn } from "@/lib/utils";
import { BOOKING_VIEW_LABEL } from "../tones";
import type { BookingCounts, BookingView } from "../types";

const TABS: { view?: BookingView; count?: keyof BookingCounts }[] = [
    { view: "to-approve", count: "toApprove" },
    { view: "today", count: "today" },
    { view: "upcoming", count: "upcoming" },
    { view: "closure", count: "closure" },
    { view: "ended", count: "ended" },
    {},
];

export default function BookingViewTabs({ active, counts, keep }: { active?: BookingView; counts: BookingCounts; keep?: string }) {
    const extra = keep ? `&${keep}` : "";
    return (
        <nav aria-label="Quick views" className="mb-4 flex flex-wrap gap-2">
            {TABS.map((t) => {
                const on = t.view === active;
                const label = t.view ? BOOKING_VIEW_LABEL[t.view] : "All";
                // Closure clashes / ended views get a warning colour when they have rows (the office must act)
                const attention = t.count && counts[t.count] > 0 && (t.view === "closure" || t.view === "to-approve");
                return (
                    <Link
                        key={label}
                        href={t.view ? `/bookings?view=${t.view}${extra}` : `/bookings${keep ? `?${keep}` : ""}`}
                        aria-current={on ? "page" : undefined}
                        className={cn(
                            "inline-flex h-9 items-center gap-2 rounded-full border px-4 text-small font-medium",
                            on ? "border-primary-600 bg-primary-600 text-white" : "border-border bg-surface text-ink-2 hover:bg-bg"
                        )}
                    >
                        {label}
                        {t.count && <span className={cn("rounded-full px-2 text-caption", on ? "bg-white/20" : attention ? "bg-warning-soft text-warning-ink" : "bg-bg")}>{counts[t.count]}</span>}
                    </Link>
                );
            })}
        </nav>
    );
}
