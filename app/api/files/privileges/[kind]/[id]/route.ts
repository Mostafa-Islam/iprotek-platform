/**
 * File: app/api/files/privileges/[kind]/[id]/route.ts
 * URL: /api/files/privileges/<partners | offers | my-partners | my-offers>/<id>
 * Purpose: Partner logos and offer pictures (Step 44): office (privileges.view) and residents (only what their card may use → else 404).
 */
import { proxyFile } from "@/lib/file-proxy";

const PATHS: Record<string, (id: string) => string> = {
    partners: (id) => `/privilege-partners/${id}/logo`,
    offers: (id) => `/privilege-offers/${id}/image`,
    "my-partners": (id) => `/my-privileges/partners/${id}/logo`,
    "my-offers": (id) => `/my-privileges/offers/${id}/image`,
};

export async function GET(request: Request, { params }: RouteContext<"/api/files/privileges/[kind]/[id]">) {
    const { kind, id } = await params;
    const path = Object.hasOwn(PATHS, kind) ? PATHS[kind](encodeURIComponent(id)) : null;
    // A resident's right to a picture can end (other tier, moved out) → never cached
    return path ? proxyFile(request, path, { noStore: kind.startsWith("my-") }) : new Response(null, { status: 404 });
}
