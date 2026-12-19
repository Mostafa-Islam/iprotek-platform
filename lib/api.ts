/**
 * File: lib/api.ts
 * Purpose: Small helpers to call the NestJS API from the server
 *          (server components and Server Actions). They send the login token
 *          from the session cookie, and send the user to /login when it's missing or expired.
 *          Which token (iProtek staff can hold two):
 *            - "/platform/…" paths, or portal = "platform" → the session token (Super Admin portal)
 *            - other paths → the support token during a support visit ("Enter company"), else the session token
 *          A refused support token (visit ended / expired) → /api/support/ended (clears it, back to the portal).
 *          Audit log IP (informational only): the X-Forwarded-For header THIS Next server received (from the proxy
 *          in front of it) is passed on as it is — nothing is made up here. The API reads it only when its
 *          TRUST_PROXY env is set; otherwise it uses the socket address.
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import { cookies, headers as requestHeaders } from "next/headers";
import { SESSION_COOKIE, SUPPORT_COOKIE } from "./session";
import { forbidden, redirect } from "next/navigation";
// API address from .env.local (server-only, no NEXT_PUBLIC_ prefix)
export const API_URL = process.env.API_URL ?? "http://localhost:4000";

// "auto" = by the path (see the header); "platform" = always the session token (e.g. /auth/me in the portal)
export type Portal = "auto" | "platform";

// The token for this call, and whether it is the support token
async function tokenFor(path: string, portal: Portal): Promise<{ token?: string; support: boolean }> {
    const jar = await cookies();
    const session = jar.get(SESSION_COOKIE)?.value;
    if (portal === "platform" || path.startsWith("/platform")) return { token: session, support: false };
    const support = jar.get(SUPPORT_COOKIE)?.value;
    return support ? { token: support, support: true } : { token: session, support: false };
}

// The X-Forwarded-For header this Next server received, passed on unchanged (audit log IP); {} when there is none.
// Also used by the login / activation actions, which call the API without a token.
export async function forwardedFor(): Promise<Record<string, string>> {
    const value = (await requestHeaders()).get("x-forwarded-for");
    return value ? { "x-forwarded-for": value } : {};
}

// "Authorization: Bearer <token>" when logged in (+ which token it was), and the received X-Forwarded-For
async function auth(path: string, portal: Portal = "auto") {
    const { token, support } = await tokenFor(path, portal);
    const headers: Record<string, string> = { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(await forwardedFor()) };
    return { headers, support };
}

// 401: not logged in / token expired → login page; a support visit that ended → back to the portal
function unauthorized(support: boolean): never {
    redirect(support ? "/api/support/ended" : "/login");
}

// GET a JSON resource. Returns undefined on 404, throws on other errors.
export async function apiGet<T>(path: string, portal: Portal = "auto"): Promise<T | undefined> {
    const { headers, support } = await auth(path, portal);
    const res = await fetch(`${API_URL}${path}`, { headers });

    // Not logged in or token expired → login page (support visit ended → portal)
    if (res.status === 401) unauthorized(support);

    // Logged in but the role doesn't allow it → app/forbidden.tsx
    if (res.status === 403) forbidden();

    // Not found (404) or invalid id (400) → let the page show its 404
    if (res.status === 404 || res.status === 400) return undefined;

    // Any other failure → Next.js error page
    if (!res.ok) {
        throw new Error(`API ${res.status} on GET ${path}`);
    }

    return (await res.json()) as T;
}

// Result of a write call: data on success, a readable message on failure
export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string };

// Sends a write request (POST / PUT / PATCH / DELETE) to the API (used by Server Actions)
export async function apiSend<T>(method: "POST" | "PUT" | "PATCH" | "DELETE", path: string, body?: unknown): Promise<ApiResult<T>> {
    const { headers, support } = await auth(path);
    const res = await fetch(`${API_URL}${path}`, {
        method,
        // Only send a JSON body when there is one (DELETE usually has none)
        headers: { ...(body !== undefined && { "content-type": "application/json" }), ...headers },
        body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    // Not logged in or token expired → login page (support visit ended → portal)
    if (res.status === 401) unauthorized(support);

    // NestJS errors look like { message: "..." } or { message: ["...", "..."] }
    const json = await res.json().catch(() => null);

    if (!res.ok) {
        const message = json?.message;
        return { ok: false, error: Array.isArray(message) ? message.join(" • ") : (message ?? `API error ${res.status}`) };
    }

    return { ok: true, data: json as T };
}

// Sends files (multipart/form-data) to the API, e.g. work-request photos. fetch sets the boundary header itself.
// tooLarge = the message for 413 (a file over the API's size limit)
export async function apiSendForm<T>(path: string, form: FormData, tooLarge = "A photo is too large — at most 5 MB each"): Promise<ApiResult<T>> {
    const { headers, support } = await auth(path);
    const res = await fetch(`${API_URL}${path}`, { method: "POST", headers, body: form });
    if (res.status === 401) unauthorized(support);
    const json = await res.json().catch(() => null);
    if (!res.ok) {
        const message = json?.message;
        // 413 = a file over the size limit: the API's own message names the file ("x.jpg" is larger than 5 MB);
        // multer's ("File too large") is replaced by the caller's text
        if (res.status === 413) return { ok: false, error: typeof message === "string" && message.includes("larger than") ? message : tooLarge };
        return { ok: false, error: Array.isArray(message) ? message.join(" • ") : (message ?? `API error ${res.status}`) };
    }
    return { ok: true, data: json as T };
}

// Raw GET (files): the API response as it is, with the login token (photo proxy route)
export async function apiFetchRaw(path: string): Promise<Response> {
    return fetch(`${API_URL}${path}`, { headers: (await auth(path)).headers });
}

// POST whose answer is streamed (the assistant's chat, Step 44): the response as it is. "signal" stops it when the browser leaves
export async function apiStream(path: string, body: string, signal: AbortSignal): Promise<Response> {
    const { headers } = await auth(path);
    return fetch(`${API_URL}${path}`, { method: "POST", headers: { "content-type": "application/json", ...headers }, body, signal, cache: "no-store" });
}

// Shortcut for POST (kept so existing actions don't change)
export function apiPost<T>(path: string, body: unknown): Promise<ApiResult<T>> {
    return apiSend<T>("POST", path, body);
}