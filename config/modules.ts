// Master list of platform modules and permission actions — drives the menu, permission matrix and company plans.

// All modules (key: label). To add a new module later → add one line here.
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
} as const; // "as const" keeps the exact keys as types

// ModuleKey = "locations" | "users" | "assets" | ...
export type ModuleKey = keyof typeof MODULES;

// Actions a role can be allowed — the columns of the permission matrix
export const ACTIONS = ["view", "create", "edit", "delete", "approve", "export"] as const;

// Action = "view" | "create" | ...
export type Action = (typeof ACTIONS)[number];