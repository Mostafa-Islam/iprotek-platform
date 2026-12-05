/**
 * File: lib/session.ts
 * Purpose: Session cookie name, shared by the API helpers, the auth actions and proxy.ts.
 *          Kept in its own tiny file so proxy.ts doesn't import server-only code.
 */
export const SESSION_COOKIE = "iprotek_session";