/**
 * File: features/maintenance/appointments/window.ts
 * Purpose: Pure helpers for visit windows (client-safe, tested in window.test.mts with node --test):
 *          - isClash / clashText: the API's 409 "Visit clash: … — save anyway?" → the dialog's "Save anyway" box
 *          - windowParts: a booked window → the form's date + times in the company time zone (reschedule defaults)
 *          - windowText: "Mon 14 Dec 2026, 09:00–11:00" (formatted by hand like lib/format.ts — no hydration mismatch)
 *          - timeOptions: the 15-minute steps of the time selects (same steps as the API)
 */

// First words of the API's clash 409 (CLASH_PREFIX in appointment.schema.ts on the API)
export const CLASH_PREFIX = "Visit clash:";

export const isClash = (error: string | null | undefined) => !!error && error.startsWith(CLASH_PREFIX);

// "Visit clash: Ahmed already has … — save anyway?" → "Ahmed already has …"
export const clashText = (error: string) => error.slice(CLASH_PREFIX.length).replace(/\s*—\s*save anyway\?\s*$/, "").trim();

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// Date and clock of an instant in the time zone
function parts(iso: string, tz: string) {
    const p = new Intl.DateTimeFormat("en-US", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(iso));
    const get = (type: string) => p.find((x) => x.type === type)?.value ?? "00";
    return { date: `${get("year")}-${get("month")}-${get("day")}`, time: `${get("hour")}:${get("minute")}` };
}

// A booked window → the form's fields
export function windowParts(startsAt: string, endsAt: string, tz: string): { date: string; start: string; end: string } {
    const s = parts(startsAt, tz);
    return { date: s.date, start: s.time, end: parts(endsAt, tz).time };
}

// "Mon 14 Dec 2026, 09:00–11:00"; no window → the fallback text
export function windowText(startsAt: string | undefined, endsAt: string | undefined, tz: string, none = "No time yet"): string {
    if (!startsAt || !endsAt) return none;
    const s = parts(startsAt, tz);
    const [y, m, d] = s.date.split("-").map(Number);
    const weekday = DAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
    return `${weekday} ${d} ${MONTHS[m - 1]} ${y}, ${s.time}–${parts(endsAt, tz).time}`;
}

// "06:00" … "22:00" every 15 minutes (visits outside these hours are rare; the API accepts any 15-minute step)
export function timeOptions(from = 6, to = 22): string[] {
    const list: string[] = [];
    for (let m = from * 60; m <= to * 60; m += 15) list.push(`${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`);
    return list;
}

// "09:00" + 2 hours → "11:00" (default end of a new window; capped at 23:45)
export function addHours(hhmm: string, hours: number): string {
    const [h, m] = hhmm.split(":").map(Number);
    const total = Math.min(h * 60 + m + hours * 60, 23 * 60 + 45);
    return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}
