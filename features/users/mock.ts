/**
 * File: features/users/mock.ts
 * Purpose: Fake residents generated from the occupied units in the Locations mock data,
 * so every resident points to a real unit. Only data.ts should import this file.
 */
import { UNITS } from "@/features/locations/mock";
import type { Resident, ResidentType } from "./types";

// Names used to build fake residents (mix of local and expat names)
const FIRST = ["Abdullah", "Maryam", "Omar", "Noora", "Hamad", "Aisha", "Yousef", "Sara", "Ali", "Latifa", "John", "Priya", "Ahmed", "Hessa", "David", "Reem"];
const LAST = ["Al-Marri", "Al-Sulaiti", "Al-Kuwari", "Al-Mohannadi", "Al-Naimi", "Haddad", "Smith", "Nair", "Al-Hajri", "Khan"];

// Pattern of types: mostly owners and master tenants, some members
const TYPES: ResidentType[] = ["owner", "master-tenant", "owner", "member", "master-tenant", "tenant-member"];

function generate(): Resident[] {
    // Take every 6th occupied unit → a few dozen residents spread over all buildings
    const occupied = UNITS.filter((u) => u.category === "unit" && u.occupancy === "occupied").filter((_, i) => i % 6 === 0);

    return occupied.map((unit, i) => {
        const first = FIRST[i % FIRST.length];
        const last = LAST[(i * 7) % LAST.length];
        const status = i % 11 === 0 ? "pending" : i % 17 === 0 ? "inactive" : "active";

        return {
            id: `USR-${String(i + 1).padStart(4, "0")}`,
            name: `${first} ${last}`,
            type: TYPES[i % TYPES.length],
            email: `${first}.${last}`.toLowerCase().replace(/[^a-z.]/g, "") + "@mail.qa",
            phone: `+974 ${5000 + ((i * 137) % 4999)} ${1000 + ((i * 271) % 8999)}`,
            unitId: unit.id,
            unitName: unit.name,
            buildingId: unit.buildingId,
            buildingName: unit.buildingName,
            levelName: unit.levelName,
            appMember: i % 4 !== 3, // most residents use the app
            tags: i % 9 === 0 ? ["VIP"] : [],
            status,
            statusDate: `2026-11-${String((i % 28) + 1).padStart(2, "0")}`,
        };
    });
}

export const RESIDENTS: Resident[] = generate();