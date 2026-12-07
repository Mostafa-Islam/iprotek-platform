/**
 * File: features/auth/portal.ts
 * Purpose: Shared types for portal access (a login for staff and residents — the API's PortalAccessService).
 *          Lives in auth so the staff and users (residents) features don't import each other.
 */

// Login status of a person with portal access: pending = activation link not used yet; undefined = no login
export type PortalStatus = "active" | "pending" | "inactive";

// Role offered in the "Give portal access" form (the page passes the company's enabled roles)
export type PortalRoleOption = { id: string; name: string };

// API status → front-end status (null = no login)
export const toPortalStatus = (status: "ACTIVE" | "INACTIVE" | "PENDING" | null | undefined): PortalStatus | undefined =>
    status ? (status.toLowerCase() as PortalStatus) : undefined;
