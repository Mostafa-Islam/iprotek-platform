/**
 * File: app/api/files/work-requests/[id]/[photoId]/route.ts
 * URL: /api/files/work-requests/<request id>/<photo id>
 * Purpose: Shows a work-request photo in the browser through the shared file proxy (lib/file-proxy.ts:
 *          login token, nosniff, private cache). The API checks the data scope (another person's request → 404).
 */
import { proxyFile } from "@/lib/file-proxy";

export async function GET(request: Request, { params }: RouteContext<"/api/files/work-requests/[id]/[photoId]">) {
    const { id, photoId } = await params;
    return proxyFile(request, `/work-requests/${encodeURIComponent(id)}/photos/${encodeURIComponent(photoId)}`);
}
