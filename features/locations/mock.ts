/**
 * File: features/locations/mock.ts
 * Purpose: Fake location data for the UI until the back end API is ready.
 * Buildings are written by hand; levels and units are generated from them
 * so all numbers match. Only data.ts should import this file.
 */
import type { Building, BuildingType, Level, Unit, UnitType } from "./types";

// ---------- Buildings ----------
export const BUILDINGS: Building[] = [
    { id: "BLD-001", code: "JEERA", name: "Jeera Compound", type: "Compound", address: "Muaither N St, Al Rayyan", levels: 3, units: 48, occupiedUnits: 44, status: "active", tags: ["Residential"] },
    { id: "BLD-002", code: "PRL", name: "Pearl Tower", type: "Highrise", address: "The Pearl, Doha", levels: 12, units: 144, occupiedUnits: 131, status: "active", tags: ["Premium"] },
    { id: "BLD-003", code: "WBO", name: "West Bay Offices", type: "Commercial", address: "West Bay, Doha", levels: 6, units: 72, occupiedUnits: 58, status: "active", tags: ["Offices"] },
    { id: "BLD-004", code: "LMH", name: "Lusail Marina Heights", type: "Highrise", address: "Marina District, Lusail", levels: 18, units: 210, occupiedUnits: 186, status: "active", tags: [] },
    { id: "BLD-005", code: "SADD", name: "Al Sadd Residences", type: "Residential", address: "Al Sadd St, Doha", levels: 8, units: 96, occupiedUnits: 83, status: "active", tags: [] },
    { id: "BLD-006", code: "OAS", name: "Old Airport Staff Housing", type: "Residential", address: "Old Airport Rd, Doha", levels: 4, units: 64, occupiedUnits: 61, status: "active", tags: ["Staff"] },
    { id: "BLD-007", code: "MSH", name: "Msheireb Mixed Use", type: "Mixed", address: "Msheireb Downtown, Doha", levels: 5, units: 40, occupiedUnits: 27, status: "active", tags: ["Retail", "Offices"] },
    { id: "BLD-008", code: "WKR", name: "Al Wakrah Villas", type: "Compound", address: "Al Wakrah", levels: 1, units: 32, occupiedUnits: 29, status: "active", tags: [] },
    { id: "BLD-009", code: "DUH", name: "Duhail Business Park", type: "Commercial", address: "Duhail, Doha", levels: 4, units: 36, occupiedUnits: 22, status: "active", tags: ["Offices"] },
    { id: "BLD-010", code: "P12", name: "Pearl Parcel P12", type: "Mixed", address: "The Pearl, Doha", levels: 1, units: 12, occupiedUnits: 0, status: "inactive", tags: ["New"] },
    { id: "BLD-011", code: "UMS", name: "Umm Salal Apartments", type: "Residential", address: "Umm Salal Mohammed", levels: 5, units: 60, occupiedUnits: 51, status: "active", tags: [] },
    { id: "BLD-012", code: "ALK", name: "Al Khor Staff Camp", type: "Compound", address: "Al Khor", levels: 2, units: 80, occupiedUnits: 77, status: "active", tags: ["Staff"] },
];

// Which unit type each building type mostly has
const UNIT_TYPE_FOR: Record<BuildingType, UnitType> = {
    Residential: "Apartment",
    Highrise: "Apartment",
    Compound: "Parcel",
    Commercial: "Office",
    Mixed: "Retail",
};

// Common areas added to the ground floor of every building ("Other Areas" tab)
const COMMON_AREAS = ["Main Lobby", "Gym", "Parking", "Plant Room"];

// Two-digit number: 3 → "03"
const pad = (n: number) => String(n).padStart(2, "0");

// "Ground Floor" for level 0, otherwise "Level 1", "Level 2"…
const levelName = (order: number) => (order === 0 ? "Ground Floor" : `Level ${order}`);

// ---------- Generate levels + units from the buildings ----------
function generate() {
    const levels: Level[] = [];
    const units: Unit[] = [];

    for (const b of BUILDINGS) {
        const unitType = UNIT_TYPE_FOR[b.type];
        const perLevel = Math.floor(b.units / b.levels); // units on each level
        let remainder = b.units % b.levels;              // extra units go to the first levels
        let index = 0;                                   // unit counter inside the building

        for (let order = 0; order < b.levels; order++) {
            const levelId = `LVL-${b.code}-${pad(order)}`;
            const count = perLevel + (remainder-- > 0 ? 1 : 0);
            let occupiedHere = 0;

            // Units on this level
            for (let n = 1; n <= count; n++) {
                // Spread occupied units evenly across the building (not all on the first levels)
                const occupied =
                    Math.floor(((index + 1) * b.occupiedUnits) / b.units) > Math.floor((index * b.occupiedUnits) / b.units);
                index++;
                if (occupied) occupiedHere++;
                const id = `${b.code}-${pad(order)}${pad(n)}`; // e.g. PRL-0101
                units.push({
                    id,
                    name: id,
                    category: "unit",
                    type: unitType,
                    buildingId: b.id,
                    buildingName: b.name,
                    levelId,
                    levelName: levelName(order),
                    areaSqm: 60 + ((order * 31 + n * 17) % 140), // fake but stable size
                    occupancy: occupied ? "occupied" : "vacant",
                    leasable: true,
                    status: b.status,
                });
            }

            // Common areas on the ground floor only
            if (order === 0) {
                COMMON_AREAS.forEach((area, i) =>
                    units.push({
                        id: `${b.code}-CA${pad(i + 1)}`,
                        name: area,
                        category: "area",
                        type: "Common Area",
                        buildingId: b.id,
                        buildingName: b.name,
                        levelId,
                        levelName: levelName(order),
                        areaSqm: 120 + i * 40,
                        occupancy: "vacant",
                        leasable: false,
                        status: b.status,
                    })
                );
            }

            levels.push({
                id: levelId,
                buildingId: b.id,
                buildingName: b.name,
                name: levelName(order),
                order,
                units: count,
                occupiedUnits: occupiedHere,
                unitTypes: order === 0 ? [unitType, "Common Area"] : [unitType],
            });
        }
    }

    return { levels, units };
}

const generated = generate();

export const LEVELS: Level[] = generated.levels;
export const UNITS: Unit[] = generated.units;