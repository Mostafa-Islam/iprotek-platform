/**
 * File: app/api/files/inspections/[id]/signatures/[party]/route.ts
 * URL: /api/files/inspections/<form id>/signatures/<STAFF | RESIDENT>
 * Purpose: A drawn signature (Step 43). Personal data: "no-store"; the API checks the company, inspections.view and the scope (→ 404).
 */
import { proxyFile } from "@/lib/file-proxy";

export async function GET(request: Request, { params }: RouteContext<"/api/files/inspections/[id]/signatures/[party]">) {
    const { id, party } = await params;
    return proxyFile(request, `/inspections/${encodeURIComponent(id)}/signatures/${encodeURIComponent(party)}`, { noStore: true });
}
