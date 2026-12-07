/**
 * File: app/api/files/work-requests/[id]/[photoId]/route.ts
 * URL: /api/files/work-requests/<request id>/<photo id>
 * Purpose: Shows a work-request photo in the browser. The browser can't send the login token to the
 *          API (it's in an httpOnly cookie), so this route asks the API with the token and passes the
 *          image through. The API checks the data scope (another person's request → 404).
 */
import { apiFetchRaw } from "@/lib/api";

export async function GET(_request: Request, { params }: RouteContext<"/api/files/work-requests/[id]/[photoId]">) {
    const { id, photoId } = await params;
    const res = await apiFetchRaw(`/work-requests/${encodeURIComponent(id)}/photos/${encodeURIComponent(photoId)}`);
    if (!res.ok) return new Response(null, { status: res.status });

    return new Response(res.body, {
        headers: {
            "content-type": res.headers.get("content-type") ?? "application/octet-stream",
            "content-disposition": res.headers.get("content-disposition") ?? "inline",
            // Private: only for the logged-in user who may see it
            "cache-control": "private, max-age=300",
        },
    });
}
