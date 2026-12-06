/**
 * File: lib/format.ts
 * Purpose: Small shared formatting helpers — dates, days left, money, masked contact info, initials.
 * Dates are formatted by hand (not toLocaleDateString) so the server and the
 * browser always produce the same text (avoids hydration errors).
 */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "2026-11-25" → "25 Nov 2026"
export function formatDate(iso: string): string {
    const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
    return `${d} ${MONTHS[m - 1]} ${y}`;
}

// "2026-12-02T08:15:00" → "2 Dec 2026, 08:15"
export function formatDateTime(iso: string): string {
    return `${formatDate(iso)}, ${iso.slice(11, 16)}`;
}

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