/**
 * File: app/api/files/service-requests/[id]/[photoId]/route.ts
 * URL: /api/files/service-requests/<request id>/<photo id>
 * Purpose: A photo of the finished work (Step 43): the API checks the company, service-requests.view and the scope (→ 404).
 */
import { proxyFile } from "@/lib/file-proxy";

export async function GET(request: Request, { params }: RouteContext<"/api/files/service-requests/[id]/[photoId]">) {
    const { id, photoId } = await params;
    return proxyFile(request, `/service-requests/${encodeURIComponent(id)}/photos/${encodeURIComponent(photoId)}`);
}
