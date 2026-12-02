/**
 * File: config/modules.ts
 * Purpose: Master list of platform modules, their features and the permission actions.
 * Used by: sidebar (show/hide), the role permission matrix (rows/columns), company plans.
 * To add a new module → add it to MODULES and its features to MODULE_FEATURES.
 * Permission strings look like "<feature>.<action>", e.g. "buildings.edit".
 */

// ---------- Modules (key: label) ----------
export const MODULES = {
    locations: "Locations",
    users: "Users & Roles",
    assets: "Assets",
    maintenance: "Maintenance",
    visitors: "Visitor Management",
    patrolling: "Patrolling",
    tenants: "Tenant Management",
    reports: "Reports",
    audit: "Audit Log",
} as const;

// ModuleKey = "locations" | "users" | "assets" | ...
export type ModuleKey = keyof typeof MODULES;

// ---------- Actions (columns of the permission matrix) ----------
export const ACTIONS = ["view", "create", "edit", "delete", "approve", "export"] as const;
export type Action = (typeof ACTIONS)[number];

// Column labels
export const ACTION_LABEL: Record<Action, string> = {
    view: "View",
    create: "Add",
    edit: "Edit",
    delete: "Delete",
    approve: "Approve",
    export: "Export",
};

// ---------- Features inside each module (rows of the permission matrix) ----------
// "actions" = which actions make sense for that feature (others are shown as "—")
export type Feature = { key: string; label: string; actions: readonly Action[] };

const CRUD: readonly Action[] = ["view", "create", "edit", "delete", "export"];
const ALL: readonly Action[] = ACTIONS;

export const MODULE_FEATURES: Record<ModuleKey, Feature[]> = {
    locations: [
        { key: "buildings", label: "Buildings", actions: CRUD },
        { key: "levels", label: "Levels", actions: CRUD },
        { key: "units", label: "Units", actions: CRUD },
    ],
    users: [
        { key: "residents", label: "Users (Residents)", actions: ALL },
        { key: "admins", label: "Admins", actions: CRUD },
        { key: "roles", label: "Roles & Permissions", actions: ["view", "create", "edit", "delete"] },
    ],
    assets: [
        { key: "assets", label: "Assets", actions: CRUD },
        { key: "asset-categories", label: "Asset Categories", actions: ["view", "create", "edit", "delete"] },
    ],
    maintenance: [
        { key: "work-orders", label: "Work Orders", actions: ALL },
        { key: "ppm", label: "Preventive Maintenance", actions: ALL },
        { key: "spare-parts", label: "Spare Parts", actions: CRUD },
    ],
    visitors: [
        { key: "visitors", label: "Visitors", actions: ALL },
        { key: "vehicles", label: "Vehicles", actions: CRUD },
    ],
    patrolling: [{ key: "patrols", label: "Patrols", actions: ALL }],
    tenants: [
        { key: "leases", label: "Leases", actions: ALL },
        { key: "tenant-requests", label: "Tenant Requests", actions: ALL },
    ],
    reports: [{ key: "reports", label: "Reports", actions: ["view", "export"] }],
    audit: [{ key: "audit-log", label: "Audit Log", actions: ["view", "export"] }],
};

// Every permission string that exists, e.g. ["buildings.view", "buildings.create", …]
export const ALL_PERMISSIONS: string[] = Object.values(MODULE_FEATURES)
    .flat()
    .flatMap((f) => f.actions.map((a) => `${f.key}.${a}`));