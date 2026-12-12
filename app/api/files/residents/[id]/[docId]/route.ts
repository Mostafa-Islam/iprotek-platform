/**
 * File: app/api/files/residents/[id]/[docId]/route.ts
 * URL: /api/files/residents/<resident id>/<document id>   (?download=1 → save instead of open)
 * Purpose: A resident document (QID / passport copy, contract…) through the shared file proxy (lib/file-proxy.ts) with
 *          "no-store": personal data is never kept in the browser cache, and every open reaches the API, which checks
 *          the company + resident-documents.view and writes a DOWNLOAD audit row (Step 34).
 */
import { proxyFile } from "@/lib/file-proxy";

export async function GET(request: Request, { params }: RouteContext<"/api/files/residents/[id]/[docId]">) {
    const { id, docId } = await params;
    return proxyFile(request, `/residents/${encodeURIComponent(id)}/documents/${encodeURIComponent(docId)}`, { noStore: true });
}
