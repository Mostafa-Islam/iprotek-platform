/**
 * File: proxy.ts
 * Purpose: Runs before every page request (Next.js 16 "proxy", was "middleware").
 *          Quick check: no session cookie → send the user to /login.
 *          The real check is done by the API, which verifies the token.
 */
import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/session";

// Pages anyone can open without logging in
const PUBLIC_PATHS = ["/login", "/activate"];

export default function proxy(req: NextRequest) {
    const { pathname } = req.nextUrl;
    const isPublic = PUBLIC_PATHS.includes(pathname);
    const hasSession = req.cookies.has(SESSION_COOKIE);

    if (!isPublic && !hasSession) {
        return NextResponse.redirect(new URL("/login", req.nextUrl));
    }

    return NextResponse.next();
}

// Skip Next.js files, images and the favicon
export const config = {
    matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|svg|ico)$).*)"],
};