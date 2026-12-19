/**
 * File: app/api/app/[key]/manifest/route.ts
 * URL: /api/app/<company's random app key>/manifest
 * Purpose: The web app manifest of one company (Step 44): name, colour and icon of the installed app. Public (phones read it without a login);
 *          the key is random, so companies can't be listed. Without an own icon: the iProtek one.
 */
import { API_URL } from "@/lib/api";
import { DEFAULT_COLOR, isReadable } from "@/features/resident-app/app-look";

type Brand = { name: string; color: string | null; iconSize: number | null };

export async function GET(_request: Request, { params }: RouteContext<"/api/app/[key]/manifest">) {
    const { key } = await params;
    const res = await fetch(`${API_URL}/app-brand/${encodeURIComponent(key)}`, { cache: "no-store" });
    if (!res.ok) return new Response(null, { status: 404 });
    const { name, color, iconSize } = (await res.json()) as Brand;
    const own = iconSize ? [{ src: `/api/app/${key}/icon`, sizes: `${iconSize}x${iconSize}`, type: "image/png", purpose: "any" }] : [];
    const manifest = {
        id: "/dashboard", // the same app after a change of name or icon
        name,
        short_name: name.length > 12 ? (name.split(/\s+/)[0] ?? name).slice(0, 12) : name,
        start_url: "/dashboard",
        scope: "/",
        display: "standalone",
        orientation: "portrait",
        background_color: "#F6F8FB",
        theme_color: color && isReadable(color) ? color : DEFAULT_COLOR,
        icons: own.length ? own : [192, 512].map((s) => ({ src: `/images/app-${s}.png`, sizes: `${s}x${s}`, type: "image/png", purpose: "any" })),
    };
    return Response.json(manifest, { headers: { "content-type": "application/manifest+json", "cache-control": "public, max-age=3600" } });
}
