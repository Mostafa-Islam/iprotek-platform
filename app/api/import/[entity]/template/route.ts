/**
 * File: app/api/import/[entity]/template/route.ts
 * URL: /api/import/<entity>/template
 * Purpose: Downloads a bulk-import template (.xlsx). The browser can't send the login token to the API
 *          (httpOnly cookie), so this route asks the API with the token and passes the file through.
 *          The API checks the entity's create permission (403) and fills the dropdowns with THIS company's codes.
 */
import { apiFetchRaw } from "@/lib/api";

export async function GET(_request: Request, { params }: RouteContext<"/api/import/[entity]/template">) {
    const { entity } = await params;
    const res = await apiFetchRaw(`/import/${encodeURIComponent(entity)}/template`);
    if (!res.ok) return new Response(null, { status: res.status });

    return new Response(res.body, {
        headers: {
            "content-type": res.headers.get("content-type") ?? "application/octet-stream",
            "content-disposition": res.headers.get("content-disposition") ?? `attachment; filename="${entity}-template.xlsx"`,
            "cache-control": "private, no-store", // company data inside
        },
    });
}
