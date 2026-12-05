/**
 * File: features/locations/payload.ts
 * Purpose: Turns the Add Building form values into the JSON the API expects:
 *          the building + every level with its generated unit numbers.
 */
import { generateUnitNumbers, levelCode, type UnitCategory } from "./layout";
import type { BuildingFormValues } from "./schema";
import type { BuildingType } from "./types";

// What POST /buildings receives
export type CreateBuildingPayload = {
    code: string;
    name: string;
    nameAr?: string;
    type: string;
    city: string;
    zone: string;
    street: string;
    buildingNo: string;
    latitude?: number;
    longitude?: number;
    levels: {
        code: string;
        name: string;
        sortOrder: number;
        units: { number: string; category: "UNIT" | "AREA"; type: string }[];
    }[];
};

// Main unit type for "parcel" units, based on the building type
const PARCEL_TYPE: Record<BuildingType, string> = {
    Residential: "apartment",
    Highrise: "apartment",
    Commercial: "office",
    Mixed: "retail",
    Compound: "parcel",
};

// Form category → database category + type
function toUnitFields(category: UnitCategory, buildingType: BuildingType) {
    if (category === "parking") return { category: "UNIT" as const, type: "parking" };
    if (category === "utility") return { category: "AREA" as const, type: "utility" };
    return { category: "UNIT" as const, type: PARCEL_TYPE[buildingType] };
}

export function toCreateBuildingPayload(values: BuildingFormValues): CreateBuildingPayload {
    const { info, location } = values;

    // Same numbers the user saw in the Numbering preview
    const units = generateUnitNumbers(info.code, values.levels, values.numbering);

    return {
        code: info.code,
        name: info.name,
        nameAr: info.nameAr || undefined,
        type: info.type.toLowerCase(), // "Residential" → "residential"
        city: location.city,
        zone: String(location.zone),
        street: String(location.street),
        buildingNo: String(location.buildingNo),
        latitude: location.lat,
        longitude: location.lng,
        levels: values.levels.map((level) => ({
            code: levelCode(level),
            name: level.name,
            sortOrder: level.order,
            // Units generated for this level (matched by its order)
            units: units
                .filter((u) => u.levelOrder === level.order)
                .map((u) => ({ number: u.number, ...toUnitFields(u.category, info.type) })),
        })),
    };
}