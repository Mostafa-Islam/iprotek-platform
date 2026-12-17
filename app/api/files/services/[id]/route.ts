/**
 * File: app/api/files/services/[id]/route.ts
 * URL: /api/files/services/<service id>
 * Purpose: A service's image for the office through the shared file proxy (Step 43). "no-store": the image of a service can be
 *          replaced under the same URL.
 */
import { proxyFile } from "@/lib/file-proxy";

export async function GET(request: Request, { params }: RouteContext<"/api/files/services/[id]">) {
    const { id } = await params;
    return proxyFile(request, `/services/${encodeURIComponent(id)}/image`, { noStore: true });
}
