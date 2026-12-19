/**
 * File: app/api/files/assistant/[id]/route.ts
 * URL: /api/files/assistant/<document id>
 * Purpose: A document of the assistant's knowledge base (Step 44; the API checks assistant.view and the company).
 */
import { proxyFile } from "@/lib/file-proxy";

export async function GET(request: Request, { params }: RouteContext<"/api/files/assistant/[id]">) {
    const { id } = await params;
    return proxyFile(request, `/assistant/knowledge/files/${encodeURIComponent(id)}/download`);
}
