/**
 * File: app/api/files/whatsapp/[id]/[messageId]/route.ts
 * URL: /api/files/whatsapp/<contact id>/<message id>
 * Purpose: A photo somebody sent on WhatsApp (Step 44, personal data → no-store; the API checks whatsapp.view and the scope).
 */
import { proxyFile } from "@/lib/file-proxy";

export async function GET(request: Request, { params }: RouteContext<"/api/files/whatsapp/[id]/[messageId]">) {
    const { id, messageId } = await params;
    return proxyFile(request, `/whatsapp/contacts/${encodeURIComponent(id)}/photos/${encodeURIComponent(messageId)}`, { noStore: true });
}
