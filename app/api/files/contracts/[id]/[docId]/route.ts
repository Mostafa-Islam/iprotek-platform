/**
 * File: app/api/files/contracts/[id]/[docId]/route.ts
 * URL: /api/files/contracts/<contract id>/<document id>   (?download=1 → save instead of open)
 * Purpose: A contract document (signed contract, ID copy…) through the shared file proxy (lib/file-proxy.ts) with
 *          "no-store": personal data is never kept in the browser cache, and every open reaches the API, which checks
 *          the company, the contract's scope + contract-documents.view and writes a DOWNLOAD audit row (Step 38).
 */
import { proxyFile } from "@/lib/file-proxy";

export async function GET(request: Request, { params }: RouteContext<"/api/files/contracts/[id]/[docId]">) {
    const { id, docId } = await params;
    return proxyFile(request, `/contracts/${encodeURIComponent(id)}/documents/${encodeURIComponent(docId)}`, { noStore: true });
}
