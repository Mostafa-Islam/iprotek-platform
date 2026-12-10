/**
 * File: app/api/files/work-orders/[id]/[photoId]/route.ts
 * URL: /api/files/work-orders/<work order id>/<photo id>
 * Purpose: Shows a work-order photo — or a photo of the request it was converted from ("From request") — through
 *          the shared file proxy (lib/file-proxy.ts). The API checks company + the work-order data scope (→ 404).
 */
import { proxyFile } from "@/lib/file-proxy";

export async function GET(request: Request, { params }: RouteContext<"/api/files/work-orders/[id]/[photoId]">) {
    const { id, photoId } = await params;
    return proxyFile(request, `/work-orders/${encodeURIComponent(id)}/photos/${encodeURIComponent(photoId)}`);
}
