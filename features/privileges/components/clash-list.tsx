"use client";
/**
 * File: features/privileges/components/clash-list.tsx
 * Purpose: Facility bookings that use the same common area as a class at the same time (Step 44): code, facility, time — nobody's name.
 */
import { formatDate, formatTime } from "@/lib/format";
import { useTimeZone } from "@/lib/time-zone";
import type { Clash } from "../types";

const SHOWN = 5;

export default function ClashList({ clashes }: { clashes: Clash[] }) {
    const tz = useTimeZone();
    return (
        <ul className="list-disc space-y-0.5 ps-5">
            {clashes.slice(0, SHOWN).map((c) => (
                <li key={c.code}>
                    {c.code} · {c.facilityName} · {formatDate(c.startsAt, tz)}, {formatTime(c.startsAt, tz)}–{formatTime(c.endsAt, tz)}
                </li>
            ))}
            {clashes.length > SHOWN && <li>and {clashes.length - SHOWN} more</li>}
        </ul>
    );
}
