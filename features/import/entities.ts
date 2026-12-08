/**
 * File: features/import/entities.ts
 * Purpose: What the wizard shows for each entity (client-safe data): description, the module it belongs to
 *          (cards hide without the module), its create permission, the list page to open after the import and
 *          the name of the code the API generates (shown as "Assigned on import" in the review).
 */
import type { ImportEntityKey } from "./types";

export type ImportEntityInfo = {
    description: string;
    module: "locations" | "users" | "maintenance"; // module key (config/modules.ts)
    permission: string; // its create permission (the API checks the same one)
    listHref: string; // "View the imported …" link
    listLabel: string;
    codeLabel?: string; // code generated on import (EMP-, AST-, VEN-, PRT-)
};

export const IMPORT_ENTITY_INFO: Record<ImportEntityKey, ImportEntityInfo> = {
    units: {
        description: "Units and common areas of existing buildings; new level codes create the level",
        module: "locations",
        permission: "units.create",
        listHref: "/locations/units",
        listLabel: "units",
    },
    residents: {
        description: "Owners, tenants and members of your units (no app logins are created)",
        module: "users",
        permission: "residents.create",
        listHref: "/users",
        listLabel: "residents",
    },
    staff: {
        description: "Technicians, cleaners, security… with skills and buildings",
        module: "users",
        permission: "staff.create",
        listHref: "/staff",
        listLabel: "staff",
        codeLabel: "Employee ID",
    },
    assets: {
        description: "Equipment with category, place, dates, cost, status and criticality",
        module: "maintenance",
        permission: "assets.create",
        listHref: "/assets",
        listLabel: "assets",
        codeLabel: "Asset code",
    },
    vendors: {
        description: "Contractors and suppliers with their services",
        module: "maintenance",
        permission: "vendors.create",
        listHref: "/vendors",
        listLabel: "vendors",
        codeLabel: "Vendor code",
    },
    parts: {
        description: "Spare parts with unit, cost, reorder level and opening stock per store",
        module: "maintenance",
        permission: "spare-parts.create",
        listHref: "/parts",
        listLabel: "spare parts",
        codeLabel: "Part code",
    },
};

// Wizard address with an entity (and optionally a preview to continue) selected
export const importHref = (entity: ImportEntityKey, jobId?: string) => `/settings/import?entity=${entity}${jobId ? `&job=${jobId}` : ""}`;

// Template download (Next route that adds the login token)
export const templateHref = (entity: ImportEntityKey) => `/api/import/${entity}/template`;
