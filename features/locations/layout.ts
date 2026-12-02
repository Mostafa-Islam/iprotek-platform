/**
 * File: features/locations/layout.ts
 * Purpose: Pure logic for the "Add Building" layout — NO React, NO UI.
 *   1) generateLevels()  → builds the floors list from a few numbers ("10 floors × 4 units")
 *   2) generateUnitNumbers() → creates unit numbers like PRL-0304 from the numbering rules
 * Pure functions = same input always gives the same output → easy to test and reuse
 * (the form preview uses them now; the NestJS back end can use the same logic later).
 */

// ---------- Types ----------

// The three unit categories (same as TimeTec: Parcel / Utilities / Parking)
export const UNIT_CATEGORIES = ["parcel", "utility", "parking"] as const;
export type UnitCategory = (typeof UNIT_CATEGORIES)[number];

// Display labels for the categories
export const CATEGORY_LABEL: Record<UnitCategory, string> = {
    parcel: "Parcel",
    utility: "Utilities",
    parking: "Parking",
};

// Kind of level — decides its name and short code
export type LevelKind = "basement" | "ground" | "floor" | "roof";

// One row of the layout table (one level of the new building)
export type LevelDraft = {
    kind: LevelKind;
    order: number;     // position from bottom: B2 = -2, B1 = -1, Ground = 0, Level 1 = 1 … Roof = top
    name: string;      // editable display name, e.g. "Level 3"
    parcel: number;    // number of parcels (apartments/offices/shops) on this level
    utility: number;   // number of utility areas (lobby, gym, plant room…)
    parking: number;   // number of parking bays
};

// Numbers typed in the quick generator
export type GeneratorInput = {
    basements: number;          // e.g. 2 → B2, B1
    hasGround: boolean;         // add a Ground Floor
    floors: number;             // typical floors above ground, e.g. 10
    hasRoof: boolean;           // add a Roof level
    parcelsPerFloor: number;    // e.g. 4
    utilitiesPerFloor: number;  // e.g. 1
    parkingPerBasement: number; // e.g. 30
};

// Numbering rule for one category (TimeTec "Unit No Configuration" + our includeLevel)
export type NumberingRule = {
    prefix: string;           // optional letters before the number, e.g. "P" for parking
    digits: 2 | 3 | 4;        // 2 → 01, 3 → 001
    resetEachLevel: boolean;  // restart at 01 on every level
    includeLevel: boolean;    // put the level code before the number: 03 + 04 → 0304
};

export type NumberingConfig = {
    unified: boolean;                           // Utilities + Parking follow Parcel's rule
    rules: Record<UnitCategory, NumberingRule>;
};

// One generated unit (used by the preview and later by "Create")
export type GeneratedUnit = {
    number: string;         // e.g. "PRL-0304"
    category: UnitCategory;
    levelOrder: number;
    levelName: string;
};

// ---------- Helpers ----------

// Pads a number with zeros: pad(3, 2) → "03"
const pad = (n: number, digits: number) => String(n).padStart(digits, "0");

// Default name for a level
export function levelName(kind: LevelKind, order: number): string {
    if (kind === "basement") return `Basement ${-order}`;
    if (kind === "ground") return "Ground Floor";
    if (kind === "roof") return "Roof";
    return `Level ${order}`;
}

// Short code used inside unit numbers: B1, G, 03, R
export function levelCode(level: Pick<LevelDraft, "kind" | "order">): string {
    if (level.kind === "basement") return `B${-level.order}`;
    if (level.kind === "ground") return "G";
    if (level.kind === "roof") return "R";
    return pad(level.order, 2);
}

// ---------- 1) Generate the levels list ----------

export function generateLevels(input: GeneratorInput): LevelDraft[] {
    const levels: LevelDraft[] = [];

    // Basements from the deepest up: B2 (order -2), B1 (order -1) — parking only
    for (let b = input.basements; b >= 1; b--) {
        levels.push({ kind: "basement", order: -b, name: levelName("basement", -b), parcel: 0, utility: 0, parking: input.parkingPerBasement });
    }

    // Ground floor — same parcels/utilities as a typical floor
    if (input.hasGround) {
        levels.push({ kind: "ground", order: 0, name: levelName("ground", 0), parcel: input.parcelsPerFloor, utility: input.utilitiesPerFloor, parking: 0 });
    }

    // Typical floors 1…N
    for (let f = 1; f <= input.floors; f++) {
        levels.push({ kind: "floor", order: f, name: levelName("floor", f), parcel: input.parcelsPerFloor, utility: input.utilitiesPerFloor, parking: 0 });
    }

    // Roof on top — one utility area (e.g. water tanks / plant room)
    if (input.hasRoof) {
        const top = input.floors + 1;
        levels.push({ kind: "roof", order: top, name: levelName("roof", top), parcel: 0, utility: 1, parking: 0 });
    }

    return levels;
}

// ---------- 2) Generate the unit numbers ----------
export function generateUnitNumbers(buildingCode: string, levels: LevelDraft[], numbering: NumberingConfig): GeneratedUnit[] {
    const units: GeneratedUnit[] = [];

    // Running counters per category (used when NOT resetting on each level)
    const counters: Record<UnitCategory, number> = { parcel: 0, utility: 0, parking: 0 };

    for (const level of levels) {
        // Restart counters at the start of each level if asked (checked per category's rule)
        for (const category of UNIT_CATEGORIES) {
            const rule = numbering.unified ? numbering.rules.parcel : numbering.rules[category];
            if (rule.resetEachLevel) counters[category] = 0;
        }

        for (const category of UNIT_CATEGORIES) {
            // Unified → every category uses Parcel's rule AND Parcel's counter (one shared sequence:
            // parcels 01–04, then utilities continue at 05) so numbers never repeat
            const rule = numbering.unified ? numbering.rules.parcel : numbering.rules[category];
            const counterKey: UnitCategory = numbering.unified ? "parcel" : category;

            for (let i = 0; i < level[category]; i++) {
                counters[counterKey]++;
                // Build: CODE-[levelCode][prefix][number]
                const levelPart = rule.includeLevel ? levelCode(level) : "";
                const number = `${buildingCode}-${levelPart}${rule.prefix}${pad(counters[counterKey], rule.digits)}`;
                units.push({ number, category, levelOrder: level.order, levelName: level.name });
            }
        }
    }

    return units;
}

// Totals per category for the summary line: { parcel: 40, utility: 11, parking: 60 }
export function countUnits(levels: LevelDraft[]): Record<UnitCategory, number> {
    return levels.reduce(
        (sum, l) => ({ parcel: sum.parcel + l.parcel, utility: sum.utility + l.utility, parking: sum.parking + l.parking }),
        { parcel: 0, utility: 0, parking: 0 }
    );
}

// Finds unit numbers that appear more than once (bad numbering rules) → shown as a warning
export function findDuplicates(units: GeneratedUnit[]): string[] {
    const seen = new Set<string>();
    const dupes = new Set<string>();
    for (const u of units) {
        if (seen.has(u.number)) dupes.add(u.number);
        seen.add(u.number);
    }
    return [...dupes];
}
// ---------- 3) Fix orders and names after adding / removing levels ----------

// Puts levels in building order (basements → ground → floors → roof) and recalculates
// their "order". A name is updated only if the user kept the default name.
export function renumberLevels(levels: LevelDraft[]): LevelDraft[] {
    const basements = levels.filter((l) => l.kind === "basement");
    const ground = levels.filter((l) => l.kind === "ground");
    const floors = levels.filter((l) => l.kind === "floor");
    const roof = levels.filter((l) => l.kind === "roof");

    // Keeps a custom name, replaces a default one
    const rename = (l: LevelDraft, order: number) => (l.name === levelName(l.kind, l.order) ? levelName(l.kind, order) : l.name);

    return [
        // Deepest basement first: B3 (-3), B2 (-2), B1 (-1)
        ...basements.map((l, i) => {
            const order = -(basements.length - i);
            return { ...l, order, name: rename(l, order) };
        }),
        ...ground.map((l) => ({ ...l, order: 0, name: rename(l, 0) })),
        ...floors.map((l, i) => ({ ...l, order: i + 1, name: rename(l, i + 1) })),
        ...roof.map((l) => ({ ...l, order: floors.length + 1, name: rename(l, floors.length + 1) })),
    ];
}
// ---------- 4) Helpers for adding a single level to an existing building ----------

// Kind of an existing level from its order (mock levels only store the order)
export function kindFromOrder(order: number): LevelKind {
    if (order < 0) return "basement";
    if (order === 0) return "ground";
    return "floor";
}

// Order of a new level: Basement 2 → -2, Ground → 0, Level 7 → 7, Roof → above the top floor
export function orderFor(kind: LevelKind, number: number, existingOrders: number[]): number {
    if (kind === "basement") return -number;
    if (kind === "ground") return 0;
    if (kind === "roof") return Math.max(0, ...existingOrders) + 1;
    return number;
}

// Next free floor number above the current top floor (default for "Add Level")
export function nextFloorNumber(existingOrders: number[]): number {
    return Math.max(0, ...existingOrders) + 1;
}