/**
 * File: app/api/events/[id]/attendees/route.ts
 * URL: /api/events/<event id>/attendees
 * Purpose: Downloads the attendee list of an event as .xlsx (the browser can't send the login token to the API). The API checks
 *          events.export (403) and the data scope (404), and logs the export.
 */
import { apiFetchRaw } from "@/lib/api";

export async function GET(_request: Request, { params }: RouteContext<"/api/events/[id]/attendees">) {
    const { id } = await params;
    const res = await apiFetchRaw(`/events/${encodeURIComponent(id)}/attendees/export`);
    if (!res.ok) return new Response(null, { status: res.status });

    return new Response(res.body, {
        headers: {
            "content-type": res.headers.get("content-type") ?? "application/octet-stream",
            "content-disposition": res.headers.get("content-disposition") ?? `attachment; filename="event-attendees.xlsx"`,
            "cache-control": "private, no-store", // names inside
        },
    });
}
