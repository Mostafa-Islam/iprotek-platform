/**
 * File: lib/format.ts
 * Purpose: Small shared formatting helpers — dates, days left, money, masked contact info, initials.
 * Dates are built by hand from their parts (not toLocaleDateString) so the server and the
 * browser always produce the same text (avoids hydration errors).
 * Timestamps ("2026-12-02T05:15:00Z") are shown in the COMPANY time zone (General settings,
 * from /auth/me): pass "tz", or use <FormattedDate> (components/ui) which reads it from context.
 * Plain dates ("2026-12-02": due dates, warranty) have no time zone and are shown as they are.
 */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const MONTHS_AR = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

// Used until the company's own time zone is known (and for companies that never set one)
export const DEFAULT_TIME_ZONE = "Asia/Qatar";

// Year, month, day, hour, minute of a timestamp in a time zone (plain dates are taken as they are)
function zonedParts(iso: string, tz: string) {
    if (iso.length <= 10) {
        const [y, m, d] = iso.split("-").map(Number);
        return { y, m, d, hh: "00", mm: "00" };
    }
    const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: tz,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
    }).formatToParts(new Date(iso));
    const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? "00";
    return { y: Number(get("year")), m: Number(get("month")), d: Number(get("day")), hh: get("hour"), mm: get("minute") };
}

// "2026-11-25" or a timestamp → "25 Nov 2026" (timestamps in the company time zone)
export function formatDate(iso: string, tz: string = DEFAULT_TIME_ZONE): string {
    const { y, m, d } = zonedParts(iso, tz);
    return `${d} ${MONTHS[m - 1]} ${y}`;
}

// "2026-12-02T05:15:00Z" → "2 Dec 2026, 08:15" (Qatar time)
export function formatDateTime(iso: string, tz: string = DEFAULT_TIME_ZONE): string {
    const { y, m, d, hh, mm } = zonedParts(iso, tz);
    return `${d} ${MONTHS[m - 1]} ${y}, ${hh}:${mm}`;
}

// The resident app in two languages (Step 44): "25 Nov 2026" / "25 نوفمبر 2026" (Arabic month names as used in Qatar, Western digits)
export function formatDateIn(locale: "en" | "ar", iso: string, tz: string = DEFAULT_TIME_ZONE): string {
    if (locale === "en") return formatDate(iso, tz);
    const { y, m, d } = zonedParts(iso, tz);
    return `${d} ${MONTHS_AR[m - 1]} ${y}`;
}

// "2 Dec 2026, 08:15" / "2 ديسمبر 2026، 08:15"
export function formatDateTimeIn(locale: "en" | "ar", iso: string, tz: string = DEFAULT_TIME_ZONE): string {
    return locale === "en" ? formatDateTime(iso, tz) : `${formatDateIn("ar", iso, tz)}، ${formatTime(iso, tz)}`;
}

// "2026-12-02T05:15:00Z" → "08:15" (time only, company time zone — e.g. the weather reading)
export function formatTime(iso: string, tz: string = DEFAULT_TIME_ZONE): string {
    const { hh, mm } = zonedParts(iso, tz);
    return `${hh}:${mm}`;
}

// "2026-12-10T11:05:00Z" → "Thursday, 10 Dec 2026" (company time zone — dashboard hero)
export function formatLongDate(iso: string, tz: string = DEFAULT_TIME_ZONE): string {
    const { y, m, d } = zonedParts(iso, tz);
    return `${WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}, ${d} ${MONTHS[m - 1]} ${y}`;
}

// "2026-12-10T11:05:00Z" → "02:05 PM" (12-hour clock, company time zone — dashboard hero)
export function formatTime12(iso: string, tz: string = DEFAULT_TIME_ZONE): string {
    const { hh, mm } = zonedParts(iso, tz);
    const h = Number(hh);
    return `${String(h % 12 || 12).padStart(2, "0")}:${mm} ${h < 12 ? "AM" : "PM"}`;
}

// Whole days from one plain date to another ("2026-12-07" → "2026-12-10" = 3) — e.g. "3 days late"
export function daysBetween(from: string, to: string): number {
    return Math.round((Date.parse(`${to.slice(0, 10)}T00:00:00Z`) - Date.parse(`${from.slice(0, 10)}T00:00:00Z`)) / 86_400_000);
}

// Two plain dates → "13–19 Nov", "28 Nov–4 Dec", "30 Dec 2026–5 Jan 2027"; one day → "13 Nov" (weekly chart bars)
export function formatDayRange(from: string, to: string): string {
    const [fy, fm, fd] = from.split("-").map(Number);
    const [ty, tm, td] = to.split("-").map(Number);
    if (from === to) return `${fd} ${MONTHS[fm - 1]}`;
    if (fy !== ty) return `${fd} ${MONTHS[fm - 1]} ${fy}–${td} ${MONTHS[tm - 1]} ${ty}`;
    if (fm !== tm) return `${fd} ${MONTHS[fm - 1]}–${td} ${MONTHS[tm - 1]}`;
    return `${fd}–${td} ${MONTHS[tm - 1]}`;
}

// A timestamp → "just now", "5 min ago", "3 h ago", "Yesterday", "4 days ago", then the date (recent activity)
export function timeAgo(iso: string, now: Date, tz: string = DEFAULT_TIME_ZONE): string {
    const minutes = Math.floor((now.getTime() - new Date(iso).getTime()) / 60_000);
    if (minutes < 1) return "just now";
    if (minutes < 60) return `${minutes} min ago`;
    if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} h ago`;
    const days = Math.floor(minutes / (24 * 60));
    if (days === 1) return "Yesterday";
    if (days < 7) return `${days} days ago`;
    return formatDate(iso, tz);
}

// "2026-12" — the current month in the company time zone ("Completed this month")
export function monthKey(tz: string = DEFAULT_TIME_ZONE, at: Date = new Date()): string {
    const { y, m } = zonedParts(at.toISOString(), tz);
    return `${y}-${String(m).padStart(2, "0")}`;
}

// "2026-12-13" — today in the company time zone (default date of a form, e.g. a leasing viewing)
export function todayKey(tz: string = DEFAULT_TIME_ZONE, at: Date = new Date()): string {
    const { y, m, d } = zonedParts(at.toISOString(), tz);
    return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

// Same month key for a timestamp (e.g. completedAt) in the company time zone
export const monthOf = (iso: string, tz: string = DEFAULT_TIME_ZONE) => monthKey(tz, new Date(iso));

// Days from today (UTC) to a "YYYY-MM-DD" date: tomorrow = 1, yesterday = -1.
// Call it on the server (data.ts), so the page and the browser show the same number.
export function daysUntil(isoDate: string): number {
    const now = new Date();
    const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    const [y, m, d] = isoDate.slice(0, 10).split("-").map(Number);
    return Math.round((Date.UTC(y, m - 1, d) - today) / 86_400_000);
}

// 12500 → "QAR 12,500.00" (by hand, like the dates)
export function formatMoney(amount: number, currency = "QAR"): string {
    const [whole, cents] = amount.toFixed(2).split(".");
    return `${currency} ${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}.${cents}`;
}

// "+974 5512 3456" → "+974 ***3456" (shows only the last 4 digits)
export function maskPhone(phone: string): string {
    const [code, ...rest] = phone.split(" ");
    const digits = rest.join("");
    return `${code} ***${digits.slice(-4)}`;
}

// "ahmed.k@ims.qa" → "a***@ims.qa"
export function maskEmail(email: string): string {
    const [user, domain] = email.split("@");
    return `${user[0]}***@${domain}`;
}

// "Ahmed Al-Kuwari" → "AA", "iProtek Support" → "IS"
export function initials(name: string): string {
    return name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0].toUpperCase())
        .join("");
}

// Same name → always the same avatar color
const AVATAR_COLORS = ["bg-primary-600", "bg-indigo", "bg-purple", "bg-teal", "bg-success", "bg-warning"];
export function avatarColor(name: string): string {
    const sum = [...name].reduce((s, c) => s + c.charCodeAt(0), 0);
    return AVATAR_COLORS[sum % AVATAR_COLORS.length];
}