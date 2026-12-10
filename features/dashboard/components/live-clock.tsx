"use client";
/**
 * File: features/dashboard/components/live-clock.tsx
 * Purpose: "Thursday, 10 Dec 2026 · 02:05 PM" in the company time zone, updated every minute (dashboard hero).
 *          The server sends the date ("initialDate"); the time appears after the page loads (no hydration mismatch:
 *          the server snapshot is null). Formatted by hand (lib/format.ts), never toLocaleString.
 */
import { useSyncExternalStore } from "react";
import { formatLongDate, formatTime12 } from "@/lib/format";

// Re-render every 15 s; the snapshot only changes once a minute
const subscribe = (onChange: () => void) => {
    const timer = setInterval(onChange, 15_000);
    return () => clearInterval(timer);
};
const minuteNow = () => Math.floor(Date.now() / 60_000);

export default function LiveClock({ tz, initialDate }: { tz: string; initialDate: string }) {
    const minute = useSyncExternalStore(subscribe, minuteNow, () => null);
    if (minute === null) return <p className="mt-2 text-small text-white/85">{initialDate}</p>;
    const iso = new Date(minute * 60_000).toISOString();
    return (
        <p className="mt-2 text-small text-white/85">
            {formatLongDate(iso, tz)} · <time className="tabular-nums">{formatTime12(iso, tz)}</time>
        </p>
    );
}
