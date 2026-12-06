/**
 * File: features/locations/types.ts
 * Purpose: TypeScript types for the Locations module (Building for now; Level and Unit come next).
 */
import type { Status } from "@/types/common";

// Building categories shown as a colored badge in the table
export type BuildingType = "Residential" | "Commercial" | "Mixed" | "Highrise" | "Compound";

// One building inside a company
export type Building = {
    id: string;            // system ID, e.g. "BLD-001"
    code: string;          // short code, used as unit prefix, e.g. "JEERA"
    name: string;          // display name, e.g. "Jeera Compound"
    type: BuildingType;
    address: string;
    levels: number;        // number of levels/floors
    units: number;         // total units
    occupiedUnits: number; // used to calculate occupancy %
    status: Status;
    tags: string[];

    // Raw fields from the API, used to fill the Edit Building form.
    // Optional because the mock data (mock.ts) doesn't have them.
    nameAr?: string;
    city?: string;
    zone?: string;         // Qatar National Address: zone no.
    street?: string;       // street no. (old seed data has street names)
    buildingNo?: string;
    latitude?: number;
    longitude?: number;
};

// Unit categories shown as a colored badge
export type UnitType = "Apartment" | "Office" | "Retail" | "Parcel" | "Common Area" | "Parking";

// One level / floor inside a building
export type Level = {
    id: string;             // e.g. "LVL-PRL-01"
    code?: string;          // B1, G, 03, R (from the API)
    buildingId: string;
    buildingName: string;   // copied for display/filtering in tables
    name: string;           // e.g. "Ground Floor", "Level 3"
    order: number;          // 0 = ground floor
    units: number;          // units on this level
    totalUnits?: number;    // units + common areas (from the API; shown when deleting the level)
    occupiedUnits: number;
    unitTypes: UnitType[];  // types present on this level
};

// One unit (or common area) inside a level
export type Unit = {
    id: string;             // e.g. "PRL-0101"
    code?: string;          // unit number, e.g. "U-0301" (from the API)
    name: string;
    category: "unit" | "area"; // "area" = common area (lobby, gym…) → "Other Areas" tab
    type: UnitType;
    rawType?: string;       // API type, e.g. "lobby" (kept when a common area is edited)
    buildingId: string;
    buildingName: string;
    levelId: string;
    levelName: string;
    areaSqm: number;
    occupancy: "occupied" | "vacant";
    leasable: boolean;
    status: Status;
};

// Lists for the cascading building → level → unit pickers (LocationPicker, the Users form).
// Passed from pages through tables and buttons. Other features import this type from core.
export type LocationLists = {
    buildings: Building[];
    levels: Level[];
    units: Unit[];          // all units and common areas; each picker decides what it shows
};
