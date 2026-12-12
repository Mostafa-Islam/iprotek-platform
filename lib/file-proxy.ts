/**
 * File: lib/file-proxy.ts
 * Purpose: The ONE way the browser gets a stored file (work-request photos, work-order photos, asset files).
 *          The browser can't send the login token (httpOnly cookie), so a Next route calls this: it asks the
 *          API with the token (the API checks company + data scope → 404 outside) and passes the bytes through.
 *          Headers:
 *          - nosniff: the browser uses the API's type (found from the magic bytes at upload), never guesses
 *          - PDFs get "Content-Security-Policy: sandbox" → a PDF opened in a tab can't run scripts on our site
 *          - cache "private, max-age=86400, immutable": a stored file never changes (every upload gets a new
 *            random stored name and a new id), and "private" keeps it out of shared caches
 *          - ?download=1 → "attachment" (Download button) instead of "inline" (open in the browser)
 *          - { noStore: true } (personal documents, Step 34): "no-store" instead — every open reaches the API, which logs
 *            it (DOWNLOAD audit row); ?download=1 is passed on to the API so the row says "Downloaded" / "Opened"
 */
import "server-only";
import { apiFetchRaw } from "@/lib/api";

export async function proxyFile(request: Request, apiPath: string, options: { noStore?: boolean } = {}): Promise<Response> {
    const download = new URL(request.url).searchParams.get("download") === "1";
    const res = await apiFetchRaw(options.noStore && download ? `${apiPath}?download=1` : apiPath);
    if (!res.ok) return new Response(null, { status: res.status, headers: options.noStore ? { "cache-control": "no-store" } : undefined });

    const type = res.headers.get("content-type") ?? "application/octet-stream";
    let disposition = res.headers.get("content-disposition") ?? "inline";
    if (download) disposition = disposition.replace(/^inline/, "attachment");

    const headers = new Headers({
        "content-type": type,
        "content-disposition": disposition,
        "x-content-type-options": "nosniff",
        "cache-control": options.noStore ? "no-store" : "private, max-age=86400, immutable",
    });
    if (type.startsWith("application/pdf")) headers.set("content-security-policy", "sandbox");
    return new Response(res.body, { headers });
}
