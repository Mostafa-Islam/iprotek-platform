/**
 * File: features/roles/mock.ts
 * Purpose: Fake roles until the back end is ready. Only data.ts should import this file.
 */
import type { Role } from "./types";

// Small helper: grant the same actions on several features
// grant(["buildings", "levels"], ["view", "edit"]) → ["buildings.view", "buildings.edit", "levels.view", "levels.edit"]
const grant = (features: string[], actions: string[]) => features.flatMap((f) => actions.map((a) => `${f}.${a}`));

export const ROLES: Role[] = [
    {
        id: "ROLE-001",
        name: "Full Access Administrator",
        description: "Full system access with all administrative privileges",
        enabled: true,
        locked: true,
        scope: "all",
        permissions: ["*"],
        updatedAt: "2026-02-19",
    },
    {
        id: "ROLE-002",
        name: "Property Manager",
        description: "Manages buildings, residents and approves maintenance for assigned buildings",
        enabled: true,
        locked: false,
        scope: "assigned",
        permissions: [
            ...grant(["buildings", "levels", "units"], ["view", "create", "edit", "export"]),
            ...grant(["residents"], ["view", "create", "edit", "approve", "export"]),
            ...grant(["admins", "assets", "ppm", "spare-parts"], ["view"]),
            ...grant(["work-orders"], ["view", "approve", "export"]),
            ...grant(["reports"], ["view", "export"]),
        ],
        updatedAt: "2026-11-25",
    },
    {
        id: "ROLE-003",
        name: "Maintenance Supervisor",
        description: "Runs work orders, preventive maintenance and spare parts",
        enabled: true,
        locked: false,
        scope: "assigned",
        permissions: [
            ...grant(["buildings", "levels", "units"], ["view"]),
            ...grant(["assets", "asset-categories"], ["view", "create", "edit"]),
            ...grant(["work-orders", "ppm"], ["view", "create", "edit", "delete", "approve", "export"]),
            ...grant(["spare-parts"], ["view", "create", "edit", "export"]),
            ...grant(["reports"], ["view"]),
        ],
        updatedAt: "2026-11-28",
    },
    {
        id: "ROLE-004",
        name: "Technician",
        description: "Sees and updates only the work orders assigned to them",
        enabled: true,
        locked: false,
        scope: "own",
        permissions: [...grant(["work-orders"], ["view", "edit"]), ...grant(["ppm", "assets", "spare-parts", "units"], ["view"])],
        updatedAt: "2026-11-30",
    },
    {
        id: "ROLE-005",
        name: "Security Officer",
        description: "Handles visitors and vehicles at the gate",
        enabled: false, // Visitor module not active yet
        locked: false,
        scope: "assigned",
        permissions: [...grant(["visitors", "vehicles"], ["view", "create", "edit"]), ...grant(["buildings", "units", "residents"], ["view"])],
        updatedAt: "2026-12-01",
    },
];