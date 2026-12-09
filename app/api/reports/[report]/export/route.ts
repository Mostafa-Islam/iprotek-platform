/**
 * File: app/api/reports/[report]/export/route.ts
 * URL: /api/reports/<report>/export?<same filters as the report page>
 * Purpose: Downloads a report as .xlsx. The browser can't send the login token to the API (httpOnly cookie), so
 *          this route asks the API with the token and passes the file through. The API checks reports.export and
 *          the module (403), applies the data scope and logs the export (EXPORT audit row).
 */
import { apiFetchRaw } from "@/lib/api";

export async function GET(request: Request, { params }: RouteContext<"/api/reports/[report]/export">) {
    const { report } = await params;
    const query = new URL(request.url).search; // "?from=…"
    const res = await apiFetchRaw(`/reports/${encodeURIComponent(report)}/export${query}`);
    if (!res.ok) return new Response(null, { status: res.status });

    return new Response(res.body, {
        headers: {
            "content-type": res.headers.get("content-type") ?? "application/octet-stream",
            "content-disposition": res.headers.get("content-disposition") ?? `attachment; filename="${report}-report.xlsx"`,
            "cache-control": "private, no-store", // company data inside
        },
    });
}
