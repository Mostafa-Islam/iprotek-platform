/**
 * File: app/api/files/events/[id]/route.ts
 * URL: /api/files/events/<id>
 * Purpose: Cover image of an event for the office through the shared file proxy (lib/file-proxy.ts). The API checks events.view + the data scope (→ 404).
 *          noStore: the image can be changed, and who may see it too.
 */
import { proxyFile } from "@/lib/file-proxy";

export async function GET(request: Request, { params }: RouteContext<"/api/files/events/[id]">) {
    const { id } = await params;
    return proxyFile(request, `/events/${encodeURIComponent(id)}/image`, { noStore: true });
}
