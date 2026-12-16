/**
 * File: app/api/files/my-community/messages/[id]/[fileId]/route.ts
 * URL: /api/files/my-community/messages/<id>/<file id>
 * Purpose: Attachment of a message for a resident through the shared file proxy (lib/file-proxy.ts). The API checks community.view + the stored recipient list (→ 404).
 */
import { proxyFile } from "@/lib/file-proxy";

export async function GET(request: Request, { params }: RouteContext<"/api/files/my-community/messages/[id]/[fileId]">) {
    const { id, fileId } = await params;
    return proxyFile(request, `/my-community/messages/${encodeURIComponent(id)}/files/${encodeURIComponent(fileId)}`);
}
