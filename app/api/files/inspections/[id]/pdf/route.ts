/**
 * File: app/api/files/inspections/[id]/pdf/route.ts
 * URL: /api/files/inspections/<form id>/pdf   (?download=1 → save instead of open)
 * Purpose: The PDF of a closed move-in / move-out form (Step 43). Personal data: "no-store", and the API writes a DOWNLOAD audit row for
 *          every open.
 */
import { proxyFile } from "@/lib/file-proxy";

export async function GET(request: Request, { params }: RouteContext<"/api/files/inspections/[id]/pdf">) {
    const { id } = await params;
    return proxyFile(request, `/inspections/${encodeURIComponent(id)}/pdf`, { noStore: true });
}
