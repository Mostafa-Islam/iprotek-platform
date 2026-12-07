/**
 * File: features/auth/activation.ts
 * Purpose: Builds the activation link from the one-time token the API returns
 *          (admins and staff portal access). Use it only in Server Actions (it reads APP_URL).
 */
// Server only: a client component importing this file fails at build time (it calls the API with the login cookie)
import "server-only";
// Front-end address, used to build the activation link
const APP_URL = process.env.APP_URL ?? "http://localhost:3000";

// "abc…" → "http://localhost:3000/activate?token=abc…"
export const activationUrl = (token: string) => `${APP_URL}/activate?token=${token}`;
