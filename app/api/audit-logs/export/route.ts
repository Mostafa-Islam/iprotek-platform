/**
 * File: app/api/audit-logs/export/route.ts
 * URL: /api/audit-logs/export?<same filters as /audit-log>
 * Purpose: Downloads the filtered audit log as .xlsx. The browser can't send the login token to the API
 *          (httpOnly cookie), so this route asks the API with the token and passes the file through.
 *          The API checks audit-log.export (403), keeps the company's own rows and logs the export (EXPORT row).
 */
import { apiFetchRaw } from "@/lib/api";

export async function GET(request: Request) {
    const query = new URL(request.url).search; // "?from=…" or ""
    const res = await apiFetchRaw(`/audit-logs/export${query}`);
    if (!res.ok) return new Response(null, { status: res.status });

    return new Response(res.body, {
        headers: {
            "content-type": res.headers.get("content-type") ?? "application/octet-stream",
            "content-disposition": res.headers.get("content-disposition") ?? `attachment; filename="audit-log.xlsx"`,
            "cache-control": "private, no-store", // company data inside
        },
    });
}
