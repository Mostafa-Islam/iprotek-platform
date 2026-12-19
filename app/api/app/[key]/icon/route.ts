/**
 * File: app/api/app/[key]/icon/route.ts
 * URL: /api/app/<company's random app key>/icon
 * Purpose: The company's app icon (Step 44, public like the manifest).
 */
import { API_URL } from "@/lib/api";

export async function GET(_request: Request, { params }: RouteContext<"/api/app/[key]/icon">) {
    const { key } = await params;
    const res = await fetch(`${API_URL}/app-brand/${encodeURIComponent(key)}/icon`, { cache: "no-store" });
    if (!res.ok) return new Response(null, { status: 404 });
    return new Response(res.body, { headers: { "content-type": "image/png", "x-content-type-options": "nosniff", "cache-control": "public, max-age=3600" } });
}
