/**
 * File: config/platform.ts
 * Purpose: iProtek Super Admin portal settings shared by its pages:
 *          platform permissions per role and the sellable modules (with "Coming soon" ones).
 *          ⚠ MIRRORS of the API: src/auth/platform-permissions.ts (permissions) and
 *            src/subscriptions/module-list.ts (SELLABLE_MODULES) — change both (CLAUDE.md §6.8).
 *          Core modules (always on) are CORE_MODULES in config/modules.ts.
 */
import type { ModuleKey } from "./modules";

export const PLATFORM_PERMISSIONS = [
    "platform.companies.view",
    "platform.companies.create",
    "platform.companies.edit",
    "platform.companies.suspend",
    "platform.companies.modules",
    "platform.companies.enter",
    "platform.email.test", // Step 41 (Platform Owner only)
] as const;
export type PlatformPermission = (typeof PLATFORM_PERMISSIONS)[number];

// Role labels and what each one may do (the API sends the real list in /auth/me → platform.permissions)
export const PLATFORM_ROLE_LABEL = { OWNER: "Platform Owner", SUPPORT: "Platform Support" } as const;

// Sold per company; built: false = shown as "Coming soon"
export const SELLABLE_MODULES: { key: ModuleKey; label: string; built: boolean }[] = [
    { key: "maintenance", label: "Asset & Maintenance", built: true },
    { key: "facilities", label: "Facility Booking", built: true }, // Step 37
    { key: "visitors", label: "Visitor Management", built: false },
    { key: "patrolling", label: "Patrolling", built: false },
    { key: "leasing", label: "Leasing & Contracts", built: true }, // Step 38 (replaced "tenants")
    { key: "communication", label: "Communication", built: true }, // Step 42
    { key: "services", label: "Resident Services", built: true }, // Step 43
    { key: "privileges", label: "Privileges & Classes", built: true }, // Step 44 (also the two below)
    { key: "assistant", label: "AI Assistant", built: true },
    { key: "whatsapp", label: "WhatsApp", built: true },
];

// Support visits: a full visit (Platform Owner) needs a reason of at least 10 characters (same as the API)
export const FULL_REASON_MIN = 10;
