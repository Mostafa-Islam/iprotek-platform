/**
 * File: app/api/files/inspections/[id]/photos/[photoId]/route.ts
 * URL: /api/files/inspections/<form id>/photos/<photo id>
 * Purpose: A photo of a move-in / move-out form (Step 43). Personal data: "no-store"; the API checks the company, inspections.view and
 *          the scope on every open (→ 404).
 */
import { proxyFile } from "@/lib/file-proxy";

export async function GET(request: Request, { params }: RouteContext<"/api/files/inspections/[id]/photos/[photoId]">) {
    const { id, photoId } = await params;
    return proxyFile(request, `/inspections/${encodeURIComponent(id)}/photos/${encodeURIComponent(photoId)}`, { noStore: true });
}
