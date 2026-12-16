/**
 * File: app/api/files/announcements/[id]/route.ts
 * URL: /api/files/announcements/<id>
 * Purpose: Cover image of an announcement for the office through the shared file proxy (lib/file-proxy.ts). The API checks announcements.view + the data scope (→ 404).
 *          noStore: the image can be changed, and who may see it too.
 */
import { proxyFile } from "@/lib/file-proxy";

export async function GET(request: Request, { params }: RouteContext<"/api/files/announcements/[id]">) {
    const { id } = await params;
    return proxyFile(request, `/announcements/${encodeURIComponent(id)}/image`, { noStore: true });
}
