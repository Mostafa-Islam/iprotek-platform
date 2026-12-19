/**
 * File: app/api/assistant/messages/route.ts
 * URL: POST /api/assistant/messages {conversationId?, text}
 * Purpose: Sends a resident's message to the API and passes the streamed answer through (Step 44; a Server Action can't stream). Only from our
 *          own pages: a request of another site has another Origin. The body isn't logged.
 */
import { apiStream } from "@/lib/api";

const MAX_BODY = 20_000;

export async function POST(request: Request) {
    const origin = request.headers.get("origin");
    if (origin && new URL(origin).host !== request.headers.get("host")) return new Response(null, { status: 403 });
    const body = await request.text();
    if (body.length > MAX_BODY) return new Response(null, { status: 413 });
    const res = await apiStream("/my-assistant/messages", body, request.signal);
    if (!res.ok || !res.body) return new Response(null, { status: res.status });
    return new Response(res.body, { headers: { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" } });
}
