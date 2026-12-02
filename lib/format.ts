/**
 * File: lib/format.ts
 * Purpose: Small shared formatting helpers — dates, masked contact info, initials.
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