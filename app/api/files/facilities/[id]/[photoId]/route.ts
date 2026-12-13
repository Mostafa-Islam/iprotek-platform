/**
 * File: app/api/files/facilities/[id]/[photoId]/route.ts
 * URL: /api/files/facilities/<facility id>/<photo id>
 * Purpose: A facility photo for the office through the shared file proxy (lib/file-proxy.ts: login token, nosniff,
 *          private cache). The API checks company + module + facilities.view + the facility's building in the scope (→ 404).
 */
import { proxyFile } from "@/lib/file-proxy";

export async function GET(request: Request, { params }: RouteContext<"/api/files/facilities/[id]/[photoId]">) {
    const { id, photoId } = await params;
    return proxyFile(request, `/facilities/${encodeURIComponent(id)}/photos/${encodeURIComponent(photoId)}`);
}
