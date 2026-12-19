/**
 * File: app/api/redeem/[token]/logo/route.ts
 * URL: /api/redeem/<partner token>/logo
 * Purpose: The partner's logo on its own page (Step 44, no login: the token is the key; the API checks it and limits the requests).
 */
import { API_URL, forwardedFor } from "@/lib/api";

export async function GET(_request: Request, { params }: RouteContext<"/api/redeem/[token]/logo">) {
    const { token } = await params;
    const res = await fetch(`${API_URL}/redeem/${encodeURIComponent(token)}/logo`, { headers: await forwardedFor() });
    if (!res.ok) return new Response(null, { status: res.status });
    return new Response(res.body, { headers: { "content-type": res.headers.get("content-type") ?? "application/octet-stream", "x-content-type-options": "nosniff", "cache-control": "private, max-age=3600" } });
}
