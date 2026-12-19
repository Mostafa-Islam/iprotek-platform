/**
 * File: app/robots.txt/route.ts
 * URL: /robots.txt
 * Purpose: Tells search engines what to read (Step 45). DEMO_MODE=on → nothing at all; otherwise the login and partner pages are fine and
 *          everything behind the login is off-limits anyway. Read per request, so one image works for demo and production.
 */
import { connection } from "next/server";
import { isDemoMode } from "@/lib/demo-mode";

export async function GET() {
    await connection(); // the server's setting now, not at build time
    const body = isDemoMode() ? "User-agent: *\nDisallow: /\n" : "User-agent: *\nDisallow: /api/\n";
    return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
