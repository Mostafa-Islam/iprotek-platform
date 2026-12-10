/**
 * File: lib/safe-next.ts
 * Purpose: The "next" page after login (a scanned QR link /a/AST-00003 → login → back to it).
 *          safeNextPath() accepts ONLY a same-site relative path, so the login page can never be used
 *          to send someone to another website (open redirect). Anything doubtful → null (the default page).
 *          Refused: not a string, too long, no leading "/", "//host" or "/\host" (protocol-relative), any
 *          backslash, space or control character, "scheme:" URLs, a decoded form that turns into one of those,
 *          and pages that make no sense after login (/login, /activate, /api/…).
 *          Pure (no imports) → tested with Node's own runner: `npm test` (lib/safe-next.test.mts).
 */

// A made-up origin: the path is resolved against it and must stay on it
const BASE = "http://next.invalid";
const MAX_LENGTH = 2048;

// Pages never used as "next"
const BLOCKED = ["/login", "/activate", "/api"];

// Spaces, control characters or a backslash anywhere → refused (browsers treat "\" like "/")
const UNSAFE_CHARS = /[\s\u0000-\u001f\u007f\\]/;

// Decodes %xx until it stops changing (at most 3 times) — "/%2F%2Fevil.com" must not slip through
function decodeFully(value: string): string | null {
    let current = value;
    for (let i = 0; i < 3; i++) {
        let next: string;
        try {
            next = decodeURIComponent(current);
        } catch {
            return null; // broken %xx
        }
        if (next === current) return current;
        current = next;
    }
    return current;
}

// Raw value from the form / URL → a safe path ("/assets/…?tab=files") or null
export function safeNextPath(raw: unknown): string | null {
    if (typeof raw !== "string" || raw.length === 0 || raw.length > MAX_LENGTH) return null;

    // Must be a path on this site: "/x", never "//x" or "/\x"
    if (!raw.startsWith("/") || raw.startsWith("//") || UNSAFE_CHARS.test(raw)) return null;

    // The decoded form must pass the same checks (no "//evil.com" or "\" hiding behind %2F / %5C)
    const decoded = decodeFully(raw);
    if (decoded === null || !decoded.startsWith("/") || decoded.startsWith("//") || UNSAFE_CHARS.test(decoded)) return null;

    // The URL parser has the last word: the result must stay on the same origin
    let url: URL;
    try {
        url = new URL(raw, BASE);
    } catch {
        return null;
    }
    if (url.origin !== BASE) return null;

    // Login / activation / front-end API routes are never a "next" page
    const path = url.pathname.toLowerCase();
    if (BLOCKED.some((b) => path === b || path.startsWith(`${b}/`))) return null;

    return `${url.pathname}${url.search}${url.hash}`;
}
