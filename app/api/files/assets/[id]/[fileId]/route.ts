/**
 * File: app/api/files/assets/[id]/[fileId]/route.ts
 * URL: /api/files/assets/<asset id>/<file id>   (?download=1 → save instead of open)
 * Purpose: An asset photo or PDF document through the shared file proxy (lib/file-proxy.ts: login token, nosniff,
 *          sandboxed PDFs, private cache). The API checks company + the asset's building in the data scope (→ 404).
 */
import { proxyFile } from "@/lib/file-proxy";

export async function GET(request: Request, { params }: RouteContext<"/api/files/assets/[id]/[fileId]">) {
    const { id, fileId } = await params;
    return proxyFile(request, `/assets/${encodeURIComponent(id)}/files/${encodeURIComponent(fileId)}`);
}
