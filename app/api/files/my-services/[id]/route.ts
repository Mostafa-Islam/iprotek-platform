/**
 * File: app/api/files/my-services/[id]/route.ts
 * URL: /api/files/my-services/<service id>
 * Purpose: A service's image for a resident (Step 43): only services offered in their own building (the API → 404 otherwise).
 */
import { proxyFile } from "@/lib/file-proxy";

export async function GET(request: Request, { params }: RouteContext<"/api/files/my-services/[id]">) {
    const { id } = await params;
    return proxyFile(request, `/my-services/catalogue/${encodeURIComponent(id)}/image`, { noStore: true });
}
