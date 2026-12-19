/**
 * File: features/auth/types.ts
 * Purpose: Types of the logged-in user — safe for client components (data.ts is server-only).
 *          Three kinds: a company user, an iProtek platform user (Super Admin portal) and an iProtek
 *          staff member inside a company (support visit, "Enter company").
 */
import type { ModuleKey } from "@/config/modules";

export type UserKind = "company" | "platform" | "support";
export type PlatformRole = "OWNER" | "SUPPORT";
export type SupportMode = "READ_ONLY" | "FULL";

// What GET /auth/me returns
export type CurrentUser = {
    id: string;
    name: string;
    email: string;
    kind: UserKind;
    // timeZone from General settings; modules = core + the sellable modules active today (subscriptions)
    // app = look of the installable resident app (Step 44; not during a support visit)
    company: { code: string; name: string; timeZone: string; modules: ModuleKey[]; app?: { key: string; color: string | null; hasIcon: boolean } } | null;
    role: { name: string; scope: "all" | "assigned" | "own"; permissions: string[] } | null;
    staffId: string | null; // this login belongs to a staff member (technician) → "My work orders"
    residentId: string | null; // an ACTIVE resident's login → the resident app (Step 44)
    locale: "en" | "ar" | null; // language of the resident app; null = not chosen
    platform: { role: PlatformRole; permissions: string[] } | null; // Super Admin portal only
    // Support visit only: the banner shows it (expiresAt = ISO date-time, 1 hour after entering)
    support: { sessionId: string; mode: SupportMode; reason: string | null; expiresAt: string; companyId: string } | null;
};
