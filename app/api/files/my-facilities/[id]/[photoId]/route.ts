/**
 * File: app/api/files/my-facilities/[id]/[photoId]/route.ts
 * URL: /api/files/my-facilities/<facility id>/<photo id>
 * Purpose: A facility photo for residents ("Book a facility") through the shared file proxy. The API checks the login is a
 *          current resident (bookings.view) and the facility is an ACTIVE one of THEIR building (→ 404 otherwise).
 */
import { proxyFile } from "@/lib/file-proxy";

export async function GET(request: Request, { params }: RouteContext<"/api/files/my-facilities/[id]/[photoId]">) {
    const { id, photoId } = await params;
    return proxyFile(request, `/my-bookings/facilities/${encodeURIComponent(id)}/photos/${encodeURIComponent(photoId)}`);
}
