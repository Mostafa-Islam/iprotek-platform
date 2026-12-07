/**
 * File: features/auth/types.ts
 * Purpose: Types of the logged-in user — safe for client components (data.ts is server-only).
 */

// What GET /auth/me returns
export type CurrentUser = {
    id: string;
    name: string;
    email: string;
    company: { code: string; name: string; timeZone: string } | null; // timeZone from General settings
    role: { name: string; scope: "all" | "assigned" | "own"; permissions: string[] } | null;
    staffId: string | null; // this login belongs to a staff member (technician) → "My work orders"
};
