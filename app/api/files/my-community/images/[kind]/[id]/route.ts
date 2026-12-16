/**
 * File: app/api/files/my-community/images/[kind]/[id]/route.ts
 * URL: /api/files/my-community/images/<announcements | events>/<id>
 * Purpose: Cover image of an announcement or event for a resident (lib/file-proxy.ts). The API checks that the resident is in
 *          the audience NOW (→ 404). noStore: the image can be changed, and who may see it too.
 */
import { proxyFile } from "@/lib/file-proxy";

export async function GET(request: Request, { params }: RouteContext<"/api/files/my-community/images/[kind]/[id]">) {
    const { kind, id } = await params;
    if (kind !== "announcements" && kind !== "events") return new Response(null, { status: 404 });
    return proxyFile(request, `/my-community/${kind}/${encodeURIComponent(id)}/image`, { noStore: true });
}
