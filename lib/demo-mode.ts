/**
 * File: lib/demo-mode.ts
 * Purpose: The demo / staging switch of the front end (Step 45): DEMO_MODE=on shows the demo strip and blocks search engines.
 *          Same word as the API's src/common/demo-mode.ts. Server only (no NEXT_PUBLIC_ prefix).
 */

// The environment, or a plain object in tests
type Env = Record<string, string | undefined>;

// True when this server runs as the demo environment
export function isDemoMode(env: Env = process.env): boolean {
    return env.DEMO_MODE?.trim().toLowerCase() === "on";
}

// Secure cookies: COOKIE_SECURE=on / off wins; otherwise on in production (HTTPS), off in development
export function secureCookies(env: Env = process.env): boolean {
    const set = env.COOKIE_SECURE?.trim().toLowerCase();
    if (set === "on") return true;
    if (set === "off") return false;
    return env.NODE_ENV === "production";
}
