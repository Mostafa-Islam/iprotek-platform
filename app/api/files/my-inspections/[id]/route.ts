/**
 * File: app/api/files/my-inspections/[id]/route.ts
 * URL: /api/files/my-inspections/<form id>   (?download=1 → save instead of open)
 * Purpose: The PDF of a resident's OWN closed form (Step 43): "no-store", logged by the API; someone else's → 404.
 */
import { proxyFile } from "@/lib/file-proxy";

export async function GET(request: Request, { params }: RouteContext<"/api/files/my-inspections/[id]">) {
    const { id } = await params;
    return proxyFile(request, `/my-inspections/${encodeURIComponent(id)}/pdf`, { noStore: true });
}
