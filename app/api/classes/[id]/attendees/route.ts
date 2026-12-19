/**
 * File: app/api/classes/[id]/attendees/route.ts
 * URL: /api/classes/<session id>/attendees
 * Purpose: Downloads the attendee list of one class date as .xlsx (Step 44). The API checks classes.export and the scope, and logs the export.
 */
import { apiFetchRaw } from "@/lib/api";

export async function GET(_request: Request, { params }: RouteContext<"/api/classes/[id]/attendees">) {
    const { id } = await params;
    const res = await apiFetchRaw(`/classes/sessions/${encodeURIComponent(id)}/attendees/export`);
    if (!res.ok) return new Response(null, { status: res.status });
    return new Response(res.body, {
        headers: {
            "content-type": res.headers.get("content-type") ?? "application/octet-stream",
            "content-disposition": res.headers.get("content-disposition") ?? `attachment; filename="class-attendees.xlsx"`,
            "cache-control": "private, no-store", // names inside
        },
    });
}
