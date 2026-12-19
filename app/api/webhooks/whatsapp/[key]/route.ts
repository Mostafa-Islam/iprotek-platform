/**
 * File: app/api/webhooks/whatsapp/[key]/route.ts
 * URL: /api/webhooks/whatsapp/<company's random key>   (the address typed at Meta)
 * Purpose: Passes Meta's webhook on to the API, which isn't reachable from the internet (Step 44).
 *          - the body goes on as the BYTES that arrived (the API checks Meta's signature over them); never parsed, never logged — nor the headers
 *          - at most 1 MB (413), also when the sender doesn't say how long it is
 *          - no login and no cookie is used or passed on; the API's signature check is the lock
 */
import { API_URL } from "@/lib/api";

const MAX_BYTES = 1024 * 1024;

// Reads at most MAX_BYTES; null = too large
async function readLimited(request: Request): Promise<Uint8Array<ArrayBuffer> | null> {
    if (Number(request.headers.get("content-length") ?? 0) > MAX_BYTES) return null;
    const reader = request.body?.getReader();
    if (!reader) return new Uint8Array();
    const parts: Uint8Array[] = [];
    let size = 0;
    for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.length;
        if (size > MAX_BYTES) {
            await reader.cancel();
            return null;
        }
        parts.push(value);
    }
    const all = new Uint8Array(size);
    let at = 0;
    for (const p of parts) {
        all.set(p, at);
        at += p.length;
    }
    return all;
}

export async function POST(request: Request, { params }: RouteContext<"/api/webhooks/whatsapp/[key]">) {
    const { key } = await params;
    const body = await readLimited(request);
    if (!body) return new Response(null, { status: 413 });
    const signature = request.headers.get("x-hub-signature-256");
    try {
        const res = await fetch(`${API_URL}/webhooks/whatsapp/${encodeURIComponent(key)}`, { method: "POST", headers: { "content-type": "application/json", ...(signature ? { "x-hub-signature-256": signature } : {}) }, body, cache: "no-store" });
        return new Response(null, { status: res.status });
    } catch {
        return new Response(null, { status: 502 }); // Meta tries again later
    }
}

// Meta checks the address once: the answer is the challenge as plain text
export async function GET(request: Request, { params }: RouteContext<"/api/webhooks/whatsapp/[key]">) {
    const { key } = await params;
    const query = new URL(request.url).searchParams;
    const wanted = new URLSearchParams();
    for (const name of ["hub.mode", "hub.verify_token", "hub.challenge"]) wanted.set(name, (query.get(name) ?? "").slice(0, 500));
    const res = await fetch(`${API_URL}/webhooks/whatsapp/${encodeURIComponent(key)}?${wanted}`, { cache: "no-store" }).catch(() => null);
    if (!res?.ok) return new Response(null, { status: res?.status ?? 502 });
    return new Response(await res.text(), { headers: { "content-type": "text/plain; charset=utf-8", "x-content-type-options": "nosniff" } });
}
