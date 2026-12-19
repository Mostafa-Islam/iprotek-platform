/**
 * File: proxy.ts
 * Purpose: Runs before every page request (Next.js 16 "proxy", was "middleware").
 *          Quick checks (routing only — the API verifies every token and is the real lock):
 *          - no session cookie → /login?next=<the page asked for> (e.g. a scanned QR link /a/AST-00003); the login
 *            action only follows a SAFE same-site path (lib/safe-next.ts)
 *          - iProtek staff (platform token) → the Super Admin portal (/platform), unless they entered a company
 *            (support cookie) — then the company pages work too
 *          - company users never see /platform (→ /dashboard; the API answers 403 anyway)
 */
import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, SUPPORT_COOKIE } from "@/lib/session";
import { readToken } from "@/lib/token";

// Pages anyone can open without logging in
const PUBLIC_PATHS = ["/login", "/activate"];

// Public addresses with a key of their own (Step 44): a partner's page (the long token of its link), WhatsApp's webhook (signed by Meta),
// the service worker with its offline page, the office app's manifest and robots.txt (the same files for everybody; browsers fetch a
// manifest without the login cookie)
const PUBLIC_PREFIXES = ["/redeem/", "/api/redeem/", "/api/webhooks/", "/sw.js", "/offline.html", "/manifest.webmanifest", "/robots.txt"];

// The installed app's manifest and icon (a random key); /api/app/snapshot is the resident's own data and needs the login
const PUBLIC_APP = /^\/api\/app\/[0-9a-f-]{36}\/(manifest|icon)$/;

export default function proxy(req: NextRequest) {
    const { pathname } = req.nextUrl;
    if (PUBLIC_PATHS.includes(pathname) || PUBLIC_PREFIXES.some((p) => pathname.startsWith(p)) || PUBLIC_APP.test(pathname)) return NextResponse.next();

    const session = readToken(req.cookies.get(SESSION_COOKIE)?.value);
    if (!session) {
        // Remember the page (path + query only) so the login can come back to it; "/" needs no "next"
        const login = new URL("/login", req.nextUrl);
        if (pathname !== "/" && !pathname.startsWith("/api/")) login.searchParams.set("next", `${pathname}${req.nextUrl.search}`);
        return NextResponse.redirect(login);
    }

    // API routes of the front end (file proxies, support exit) decide for themselves
    if (pathname.startsWith("/api/")) return NextResponse.next();

    const platformPage = pathname === "/platform" || pathname.startsWith("/platform/");
    const supporting = req.cookies.has(SUPPORT_COOKIE);

    // iProtek staff: company pages only during a support visit
    if (session.kind === "platform" && !platformPage && !supporting) {
        return NextResponse.redirect(new URL("/platform", req.nextUrl));
    }
    // Company users: no Super Admin portal
    if (session.kind !== "platform" && platformPage) {
        return NextResponse.redirect(new URL("/dashboard", req.nextUrl));
    }

    return NextResponse.next();
}

// Skip Next.js files, images and the favicon
export const config = {
    matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\.(?:png|jpg|svg|ico)$).*)"],
};
