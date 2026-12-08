/**
 * File: lib/api.ts
 * Purpose: Small helpers to call the NestJS API from the server
 *          (server components and Server Actions). They send the login token
 *          from the session cookie, and send the user to /login when it's missing or expired.
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
import { cookies } from "next/headers";
import { SESSION_COOKIE } from "./session";
import { forbidden, redirect } from "next/navigation";
// API address from .env.local (server-only, no NEXT_PUBLIC_ prefix)
export const API_URL = process.env.API_URL ?? "http://localhost:4000";

// "Authorization: Bearer <token>" when logged in
async function authHeaders(): Promise<Record<string, string>> {
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    return token ? { authorization: `Bearer ${token}` } : {};
}

// GET a JSON resource. Returns undefined on 404, throws on other errors.
export async function apiGet<T>(path: string): Promise<T | undefined> {
    const res = await fetch(`${API_URL}${path}`, { headers: await authHeaders() });

    // Not logged in or token expired → login page
    if (res.status === 401) redirect("/login");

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
    const res = await fetch(`${API_URL}${path}`, {
        method,
        // Only send a JSON body when there is one (DELETE usually has none)
        headers: { ...(body !== undefined && { "content-type": "application/json" }), ...(await authHeaders()) },
        body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    // Not logged in or token expired → login page
    if (res.status === 401) redirect("/login");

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
    const res = await fetch(`${API_URL}${path}`, { method: "POST", headers: await authHeaders(), body: form });
    if (res.status === 401) redirect("/login");
    const json = await res.json().catch(() => null);
    if (!res.ok) {
        const message = json?.message;
        // 413 = a file over the size limit (multer)
        if (res.status === 413) return { ok: false, error: tooLarge };
        return { ok: false, error: Array.isArray(message) ? message.join(" • ") : (message ?? `API error ${res.status}`) };
    }
    return { ok: true, data: json as T };
}

// Raw GET (files): the API response as it is, with the login token (photo proxy route)
export async function apiFetchRaw(path: string): Promise<Response> {
    return fetch(`${API_URL}${path}`, { headers: await authHeaders() });
}

// Shortcut for POST (kept so existing actions don't change)
export function apiPost<T>(path: string, body: unknown): Promise<ApiResult<T>> {
    return apiSend<T>("POST", path, body);
}