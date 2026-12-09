/**
 * File: lib/session.ts
 * Purpose: Cookie names, shared by the API helpers, the auth / platform actions and proxy.ts.
 *          Kept in its own tiny file so proxy.ts doesn't import server-only code.
 *          - SESSION_COOKIE: the login token (company user, or iProtek staff in the Super Admin portal)
 *          - SUPPORT_COOKIE: iProtek staff inside a company ("Enter company", 1-hour support token)
 */
export const SESSION_COOKIE = "iprotek_session";
export const SUPPORT_COOKIE = "iprotek_support";

// Support tokens last 1 hour (same as the API)
export const SUPPORT_MAX_AGE = 60 * 60;
