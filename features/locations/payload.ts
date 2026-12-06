/**
 * File: features/locations/payload.ts
 * Purpose: Turns the Locations form values into the JSON the API expects (no React, no fetch):
 *          - Add Building: the building + every level with its generated unit numbers
 *          - Edit Building: Building → form values, and form values → PATCH body
 *          - Add Level: the level + its units (same numbering as new buildings)
 *          - Add Unit: next free unit numbers per level + the bulk POST body
 *          - Edit Unit: form values → PATCH body (keeps the real type of common areas)
 */
import type { DefaultValues } from "react-hook-form";
import { LEVEL_NUMBERING, generateUnitNumbers, kindOfLevel, levelCode, nextUnitNumbers, orderFor, type UnitCategory } from "./layout";
import {
    BUILDING_TYPES,
    QATAR_CITIES,
    type BuildingEditInput,
    type BuildingEditValues,
    type BuildingFormValues,
    type LevelFormValues,
    type UnitEditValues,
    type UnitFormValues,
} from "./schema";
import type { Building, BuildingType, Level, Unit, UnitType } from "./types";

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

// ---------- Add Level ----------

// One unit in a POST body (POST /levels and POST /units)
type ApiUnitItem = { number: string; category: "UNIT" | "AREA"; type: string; areaSqm?: number };

// What POST /levels receives
export type CreateLevelPayload = {
    buildingId: string;
    code: string;      // B1, G, 03, R
    name: string;
    sortOrder: number;
    units: ApiUnitItem[];
};

// Counts of an existing level from its units: parking bays → parking, other units → parcel, common areas → utility
export function countsOf(levelId: string, units: Unit[]) {
    const here = units.filter((u) => u.levelId === levelId);
    return {
        parcel: here.filter((u) => u.category === "unit" && u.type !== "Parking").length,
        utility: here.filter((u) => u.category === "area").length,
        parking: here.filter((u) => u.category === "unit" && u.type === "Parking").length,
    };
}

// Add Level form values → POST /levels body (the same numbers as the Unit Setup preview)
export function toCreateLevelPayload(values: LevelFormValues, building: Building, levels: Level[], units: Unit[]): CreateLevelPayload {
    // Unit counts from the chosen setup
    const counts =
        values.setup === "custom"
            ? { parcel: values.parcel, utility: values.utility, parking: values.parking }
            : values.setup === "copy"
                ? countsOf(values.copyFromLevelId, units)
                : { parcel: 0, utility: 0, parking: 0 };

    // Position in the building (roof goes above the current top floor)
    const existingOrders = levels.filter((l) => l.buildingId === building.id).map((l) => l.order);
    const draft = { kind: values.kind, order: orderFor(values.kind, values.number, existingOrders), name: values.name, ...counts };

    return {
        buildingId: building.id,
        code: levelCode(draft),
        name: values.name,
        sortOrder: draft.order,
        units: generateUnitNumbers(building.code, [draft], LEVEL_NUMBERING).map((u) => ({
            number: u.number,
            ...toUnitFields(u.category, building.type),
        })),
    };
}

// ---------- Add Unit (bulk) and Edit Unit ----------

// Form unit type → database category + type
const UNIT_TYPE_FIELDS: Record<UnitType, { category: "UNIT" | "AREA"; type: string }> = {
    Apartment: { category: "UNIT", type: "apartment" },
    Office: { category: "UNIT", type: "office" },
    Retail: { category: "UNIT", type: "retail" },
    Parcel: { category: "UNIT", type: "parcel" },
    Parking: { category: "UNIT", type: "parking" },
    "Common Area": { category: "AREA", type: "common-area" },
};

// Group used to pick which existing numbers a new unit continues (parking with parking, areas with areas…)
const groupOf = (type: UnitType) => (type === "Common Area" ? "area" : type === "Parking" ? "parking" : "unit");

// Unit number as stored (areas show a name like "Lobby"; their number is in "code")
const numberOf = (u: Unit) => u.code ?? u.name;

// One unit that "Add Unit" will create
export type PlannedUnit = { levelId: string; levelName: string; number: string };

// Next free unit numbers for the chosen levels (used by the preview AND the POST body):
//   - level has units → continue their pattern (U-0301…U-0304 → U-0305…),
//     preferring units of the same group (e.g. parking bays when adding parking)
//   - level is empty  → "<building code>-<level code>NN", e.g. PRL-0301
// Numbers already used anywhere in the building are skipped.
export function planNewUnits(
    input: { type?: UnitType; levelIds: string[]; perLevel: number },
    building: Building,
    levels: Level[],
    units: Unit[],
): PlannedUnit[] {
    if (input.perLevel <= 0) return [];

    const inBuilding = units.filter((u) => u.buildingId === building.id);
    const used = new Set(inBuilding.map(numberOf));
    const group = input.type ? groupOf(input.type) : "unit";

    return levels
        .filter((l) => l.buildingId === building.id && input.levelIds.includes(l.id))
        .flatMap((level) => {
            const onLevel = inBuilding.filter((u) => u.levelId === level.id);
            const sameGroup = onLevel.filter((u) => groupOf(u.type) === group);
            const source = (sameGroup.length > 0 ? sameGroup : onLevel).map(numberOf);

            const code = level.code ?? levelCode({ kind: kindOfLevel(level), order: level.order });
            return nextUnitNumbers(source, `${building.code}-${code}`, input.perLevel, used).map((number) => ({
                levelId: level.id,
                levelName: level.name,
                number,
            }));
        });
}

// What POST /units receives
export type CreateUnitsPayload = {
    buildingId: string;
    units: (ApiUnitItem & { levelId: string })[];
};

// Add Unit form values + planned numbers → POST /units body
export function toCreateUnitsPayload(values: UnitFormValues, planned: PlannedUnit[]): CreateUnitsPayload {
    return {
        buildingId: values.buildingId,
        units: planned.map((p) => ({
            levelId: p.levelId,
            number: p.number,
            ...UNIT_TYPE_FIELDS[values.type],
            areaSqm: values.builtUpArea, // optional; the other step-2 fields aren't saved yet
        })),
    };
}

// What PATCH /units/:id receives
export type UpdateUnitPayload = {
    number: string;
    category: "UNIT" | "AREA";
    type: string;
    areaSqm: number | null; // null clears it
};

// Edit Unit form values → PATCH body.
// Type not changed → keep the real API type (e.g. "lobby", "shop") instead of the generic one.
export function toUpdateUnitPayload(values: UnitEditValues, unit: Unit): UpdateUnitPayload {
    const fields: { category: "UNIT" | "AREA"; type: string } =
        values.type === unit.type && unit.rawType
            ? { category: unit.category === "area" ? "AREA" : "UNIT", type: unit.rawType }
            : UNIT_TYPE_FIELDS[values.type];
    return { number: values.number, ...fields, areaSqm: values.areaSqm ?? null };
}
