/**
 * File: features/roles/types.ts
 * Purpose: Types for roles and permissions (one role covers all modules).
 */

// Which records a role can see
//   all      → every building of the company
//   assigned → only the buildings assigned to the admin
//   own      → only records the admin created / is assigned to (e.g. a technician's work orders)
export type DataScope = "all" | "assigned" | "own";

export type Role = {
    id: string;               // e.g. "ROLE-001"
    name: string;
    description: string;
    enabled: boolean;         // disabled role → its admins cannot log in
    locked: boolean;          // system role (Full Access) — cannot be edited or deleted
    scope: DataScope;
    permissions: string[];    // e.g. ["buildings.view", "work-orders.approve"] or ["*"] for everything
    updatedAt: string;        // ISO date
};
// Labels + explanations for the data scope (used in the form and the roles list)
export const SCOPE_INFO: Record<DataScope, { label: string; description: string }> = {
    all: { label: "All buildings", description: "Sees every building of the company" },
    assigned: { label: "Assigned buildings", description: "Only the buildings assigned to the admin" },
    own: { label: "Own records", description: "Only records they created or are assigned to" },
};