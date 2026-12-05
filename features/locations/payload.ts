/**
 * File: features/locations/payload.ts
 * Purpose: Turns the Add Building form values into the JSON the API expects:
 *          the building + every level with its generated unit numbers.
 *          Also: Building → Edit form values, and Edit form values → PATCH body.
 */
import type { DefaultValues } from "react-hook-form";
import { generateUnitNumbers, levelCode, type UnitCategory } from "./layout";
import { BUILDING_TYPES, QATAR_CITIES, type BuildingEditInput, type BuildingEditValues, type BuildingFormValues } from "./schema";
import type { Building, BuildingType } from "./types";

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

// ---------- Edit Building ----------

// What PATCH /buildings/:id receives (no code, levels or units; null clears a field)
export type UpdateBuildingPayload = {
    name: string;
    nameAr: string | null;
    type: string;
    status: "ACTIVE" | "INACTIVE";
    city: string;
    zone: string;
    street: string;
    buildingNo: string;
    latitude: number | null;
    longitude: number | null;
};

// "66" → 66; anything that isn't a whole number (e.g. old street names) → undefined (empty field)
const toNumber = (v?: string) => (v && /^\d+$/.test(v.trim()) ? Number(v) : undefined);

// Keeps a value only if it is one of the form's options (otherwise the select starts empty)
const pick = <T extends string>(options: readonly T[], v?: string) => options.find((o) => o === v);

// Building → starting values of the Edit Building form
export function toEditBuildingDefaults(building: Building): DefaultValues<BuildingEditInput> {
    return {
        info: {
            name: building.name,
            nameAr: building.nameAr ?? "",
            code: building.code, // shown read-only
            type: pick(BUILDING_TYPES, building.type),
            // Not saved by the API yet (fields hidden on Edit)
            description: "",
            tags: [],
            images: [],
            attachments: [],
        },
        location: {
            zone: toNumber(building.zone),
            street: toNumber(building.street),
            buildingNo: toNumber(building.buildingNo),
            city: pick(QATAR_CITIES, building.city),
            address: "",
            lat: building.latitude,
            lng: building.longitude,
        },
        status: building.status,
    };
}

// Edit form values → PATCH body
export function toUpdateBuildingPayload(values: BuildingEditValues): UpdateBuildingPayload {
    const { info, location } = values;
    return {
        name: info.name,
        nameAr: info.nameAr || null,
        type: info.type.toLowerCase(), // "Residential" → "residential"
        status: values.status === "active" ? "ACTIVE" : "INACTIVE",
        city: location.city,
        zone: String(location.zone),
        street: String(location.street),
        buildingNo: String(location.buildingNo),
        // Empty GPS → null (clears it in the database)
        latitude: location.lat ?? null,
        longitude: location.lng ?? null,
    };
}
