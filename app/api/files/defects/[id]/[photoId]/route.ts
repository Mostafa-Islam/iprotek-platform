/**
 * File: app/api/files/defects/[id]/[photoId]/route.ts
 * URL: /api/files/defects/<defect id>/<photo id>
 * Purpose: Shows a defect photo — or a photo of the work request it was converted from — through the shared file proxy
 *          (lib/file-proxy.ts). The API checks company + the defect data scope (→ 404). Step 36.
 */
import { proxyFile } from "@/lib/file-proxy";

export async function GET(request: Request, { params }: RouteContext<"/api/files/defects/[id]/[photoId]">) {
    const { id, photoId } = await params;
    return proxyFile(request, `/defects/${encodeURIComponent(id)}/photos/${encodeURIComponent(photoId)}`);
}
