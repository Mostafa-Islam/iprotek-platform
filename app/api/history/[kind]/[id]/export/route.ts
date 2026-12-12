/**
 * File: app/api/history/[kind]/[id]/export/route.ts
 * URL: /api/history/units/<unit id>/export?from=&to=&types=&status=  (same for buildings)
 * Purpose: Downloads a unit / building history as .xlsx. The browser can't send the login token to the API
 *          (httpOnly cookie), so this route asks the API with the token and passes the file through. The API checks
 *          the place's view permission + reports.export (403), the company (404), the data scope of every source,
 *          and logs the export (EXPORT audit row).
 */
import { apiFetchRaw } from "@/lib/api";

// Only these two API paths
const KINDS = new Set(["units", "buildings"]);

export async function GET(request: Request, { params }: RouteContext<"/api/history/[kind]/[id]/export">) {
    const { kind, id } = await params;
    if (!KINDS.has(kind)) return new Response(null, { status: 404 });

    const query = new URL(request.url).search; // "?from=…"
    const res = await apiFetchRaw(`/${kind}/${encodeURIComponent(id)}/history/export${query}`);
    if (!res.ok) return new Response(null, { status: res.status });

    return new Response(res.body, {
        headers: {
            "content-type": res.headers.get("content-type") ?? "application/octet-stream",
            "content-disposition": res.headers.get("content-disposition") ?? `attachment; filename="history.xlsx"`,
            "cache-control": "private, no-store", // company data inside
        },
    });
}
