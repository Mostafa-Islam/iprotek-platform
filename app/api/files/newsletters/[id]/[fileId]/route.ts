/**
 * File: app/api/files/newsletters/[id]/[fileId]/route.ts
 * URL: /api/files/newsletters/<id>/<file id>
 * Purpose: Attachment of a newsletter for the office through the shared file proxy (lib/file-proxy.ts). The API checks newsletters.view + the data scope (→ 404).
 */
import { proxyFile } from "@/lib/file-proxy";

export async function GET(request: Request, { params }: RouteContext<"/api/files/newsletters/[id]/[fileId]">) {
    const { id, fileId } = await params;
    return proxyFile(request, `/newsletters/${encodeURIComponent(id)}/files/${encodeURIComponent(fileId)}`);
}
