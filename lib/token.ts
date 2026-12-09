/**
 * File: lib/token.ts
 * Purpose: Reads the public part of a login token (JWT payload) WITHOUT checking its signature — only to route
 *          pages (proxy.ts: which portal) and to find the support visit to end. Never used to allow anything:
 *          the API checks every token. Safe for the proxy (no server-only imports).
 */
export type TokenKind = "company" | "platform" | "support";

// What the routing needs from a token
export type TokenInfo = { kind: TokenKind; companyId: string | null; sessionId?: string };

// "header.payload.signature" → payload (null when it can't be read)
export function readToken(token: string | undefined): TokenInfo | null {
    if (!token) return null;
    try {
        const part = token.split(".")[1];
        const json = atob(part.replace(/-/g, "+").replace(/_/g, "/"));
        const payload = JSON.parse(json) as { kind?: TokenKind; companyId?: string | null; sessionId?: string };
        // Tokens made before Step 26 have no "kind": a company id means a company user
        const kind = payload.kind ?? (payload.companyId ? "company" : "platform");
        return { kind, companyId: payload.companyId ?? null, sessionId: payload.sessionId };
    } catch {
        return null;
    }
}
