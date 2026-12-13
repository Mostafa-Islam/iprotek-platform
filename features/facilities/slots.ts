/**
 * File: features/facilities/slots.ts
 * Purpose: Pure helpers for the availability grid and the booking dialogs (client-safe, tested in slots.test.mts):
 *          - endOptions(): the end times a booking can have from a chosen cell — consecutive cells that still have room,
 *            up to the facility's longest booking and at least its shortest
 *          - shiftDate() / weekdayOf(): date maths on "YYYY-MM-DD" (no time zone: the API already gave local days)
 *          - timeSteps(): every 15 minutes, for the office's free start / end selects ("24:00" as the last end)
 *          - hoursText(): "Sun–Thu 06:00–22:00 · Fri 14:00–22:00 · Sat closed"
 *          The API checks every rule again (booking-rules.ts); these only build friendly choices.
 */
import type { Cell, OpeningHours } from "./types.ts";

// "09:30" → 570; "24:00" → 1440
export const minutesOf = (hhmm: string) => {
    const [h, m] = hhmm.split(":").map(Number);
    return h * 60 + m;
};

// 570 → "09:30"
export const clockOf = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

// End times from cells[from]: the cells must follow each other, be "free" and have room for `pax` places
export function endOptions(cells: Cell[], from: number, rules: { minMinutes: number; maxMinutes: number }, pax = 1): string[] {
    const start = cells[from];
    if (!start || start.state !== "free" || start.left < pax) return [];
    const begin = minutesOf(start.start);
    const out: string[] = [];
    for (let i = from; i < cells.length; i++) {
        const c = cells[i];
        if (c.state !== "free" || c.left < pax) break;
        if (i > from && cells[i - 1].end !== c.start) break; // a gap in the hours
        const length = minutesOf(c.end) - begin;
        if (length > rules.maxMinutes) break;
        if (length >= rules.minMinutes) out.push(c.end);
    }
    return out;
}

// "2026-12-14" + n days
export function shiftDate(date: string, days: number): string {
    const d = new Date(`${date}T00:00:00.000Z`);
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
}

// 0 = Sunday … 6 = Saturday
export const weekdayOf = (date: string) => new Date(`${date}T00:00:00.000Z`).getUTCDay();

// "00:00" … "23:45" (start) or "00:15" … "24:00" (end), every 15 minutes
export function timeSteps(forEnd = false): string[] {
    const list: string[] = [];
    for (let m = forEnd ? 15 : 0; m <= (forEnd ? 1440 : 1425); m += 15) list.push(clockOf(m));
    return list;
}

const SHORT_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// Days with the same window grouped when they follow each other: "Sun–Thu 06:00–22:00 · Fri 14:00–22:00 · Sat closed"
export function hoursText(hours: OpeningHours): string {
    const text = (i: number) => (hours[i] ? `${hours[i]!.open}–${hours[i]!.close}` : "closed");
    const groups: { from: number; to: number; text: string }[] = [];
    for (let i = 0; i < 7; i++) {
        const last = groups.at(-1);
        if (last && last.text === text(i) && last.to === i - 1) last.to = i;
        else groups.push({ from: i, to: i, text: text(i) });
    }
    return groups.map((g) => `${SHORT_DAYS[g.from]}${g.to > g.from ? `–${SHORT_DAYS[g.to]}` : ""} ${g.text}`).join(" · ");
}

// ---------- Booking windows in the company time zone ----------

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Date and clock of an instant in the time zone
function partsOf(iso: string, tz: string) {
    const p = new Intl.DateTimeFormat("en-US", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(iso));
    const get = (type: string) => p.find((x) => x.type === type)?.value ?? "00";
    return { date: `${get("year")}-${get("month")}-${get("day")}`, time: `${get("hour")}:${get("minute")}` };
}

// "Mon 14 Dec 2026, 18:00–20:00" (an end at midnight shows as 24:00; formatted by hand — no hydration mismatch)
export function windowText(startsAt: string, endsAt: string, tz: string): string {
    const s = partsOf(startsAt, tz);
    const e = partsOf(endsAt, tz);
    const [y, m, d] = s.date.split("-").map(Number);
    const end = e.time === "00:00" && e.date !== s.date ? "24:00" : e.time;
    return `${SHORT_DAYS[weekdayOf(s.date)]} ${d} ${MONTHS[m - 1]} ${y}, ${s.time}–${end}`;
}

// A booking window → the local day and times (the office's "book again" defaults, the resident's dialog title)
export function windowParts(startsAt: string, endsAt: string, tz: string): { date: string; start: string; end: string } {
    const s = partsOf(startsAt, tz);
    const e = partsOf(endsAt, tz);
    return { date: s.date, start: s.time, end: e.time === "00:00" && e.date !== s.date ? "24:00" : e.time };
}
