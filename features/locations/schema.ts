/**
 * File: features/locations/schema.ts
  * Purpose: Zod validation rules for the Locations forms (Add / Edit Unit, Add / Edit Building, Add / Edit Level).
 * The same rules can be reused in the NestJS back end later.
 */
import { z } from "zod";
import { findDuplicates, generateUnitNumbers, orderFor } from "./layout";
// Allowed unit types (same values as the UnitType type)
export const UNIT_TYPES = ["Apartment", "Office", "Retail", "Parcel", "Parking", "Common Area"] as const;

// ---------- Add Unit (bulk) ----------
export const unitFormSchema = z.object({
    // Step 1 — General
    type: z.enum(UNIT_TYPES, { error: "Select a unit type" }),
    description: z.string().max(250, "Maximum 250 characters"),
    tags: z.array(z.string()),

    // Step 1 — Level assignment
    buildingId: z.string().min(1, "Select a building"),
    levelIds: z.array(z.string()).min(1, "Select at least one level"),
    unitsPerLevel: z
        .number({ error: "Enter a number" })
        .int("Whole numbers only")
        .min(1, "At least 1 unit")
        .max(50, "Maximum 50 units per level"),

    // Step 2 — Unit information (optional fields)
    builtUpArea: z.number({ error: "Enter a number" }).positive("Must be more than 0").optional(),
    leasable: z.boolean(),
    photos: z.array(z.instanceof(File)),
    floorPlans: z.array(z.instanceof(File)),
});

// Form value types: "Input" = while typing, "Values" = after validation
export type UnitFormInput = z.input<typeof unitFormSchema>;
export type UnitFormValues = z.output<typeof unitFormSchema>;

// Fields checked when pressing "Next" on step 1
export const UNIT_STEP1_FIELDS = ["type", "description", "buildingId", "levelIds", "unitsPerLevel"] as const;
// ---------- Add Building (4 steps) ----------

// Allowed building types (same values as the BuildingType type)
export const BUILDING_TYPES = ["Residential", "Commercial", "Mixed", "Highrise", "Compound"] as const;

// Qatar municipalities for the address
export const QATAR_CITIES = ["Doha", "Al Rayyan", "Lusail", "Al Wakrah", "Al Khor", "Umm Salal", "Al Daayen", "Al Shamal", "Al Sheehaniya"] as const;

// Reusable rule: whole number between 0 and 200 (unit counts on a level)
const count = z.number({ error: "Enter a number" }).int("Whole numbers only").min(0, "Cannot be negative").max(200, "Maximum 200");

// Numbering rule for one unit category (Parcel / Utilities / Parking)
const numberingRule = z.object({
    prefix: z.string().max(3, "Maximum 3 characters").regex(/^[A-Za-z]*$/, "Letters only"),
    digits: z.union([z.literal(2), z.literal(3), z.literal(4)]),
    resetEachLevel: z.boolean(),
    includeLevel: z.boolean(),
});

// Step 1 — Building information (shared by Add and Edit Building)
const buildingInfoSchema = z.object({
    name: z.string().trim().min(2, "Enter the building name"),
    nameAr: z.string().trim().optional(),
    code: z
        .string()
        .trim()
        .min(2, "2–6 characters")
        .max(6, "2–6 characters")
        .regex(/^[A-Z0-9]+$/, "Capital letters and numbers only (e.g. PRL)"),
    type: z.enum(BUILDING_TYPES, { error: "Select a building type" }),
    description: z.string().max(250, "Maximum 250 characters"),
    tags: z.array(z.string()),
    images: z.array(z.instanceof(File)).max(5, "Maximum 5 images"),
    attachments: z.array(z.instanceof(File)).max(5, "Maximum 5 files"),
});

// Step 2 — Location (Qatar National Address: Zone / Street / Building No.), shared by Add and Edit
const buildingLocationSchema = z.object({
    zone: z.number({ error: "Enter the zone number" }).int().min(1, "1–99").max(99, "1–99"),
    street: z.number({ error: "Enter the street number" }).int().min(1, "Invalid street number"),
    buildingNo: z.number({ error: "Enter the building number" }).int().min(1, "Invalid building number"),
    city: z.enum(QATAR_CITIES, { error: "Select a city" }),
    address: z.string().max(200, "Maximum 200 characters"),
    lat: z.number().min(-90).max(90).optional(),
    lng: z.number().min(-180).max(180).optional(),
});

export const buildingFormSchema = z.object({
    info: buildingInfoSchema,
    location: buildingLocationSchema,

    // Step 3 — Layout (one row per level)
    levels: z
        .array(
            z.object({
                kind: z.enum(["basement", "ground", "floor", "roof"]),
                order: z.number().int(),
                name: z.string().trim().min(1, "Name required"),
                parcel: count,
                utility: count,
                parking: count,
            })
        )
        .min(1, "Add at least one level")
        // The building must have at least one unit of any kind
        .refine((levels) => levels.some((l) => l.parcel + l.utility + l.parking > 0), "The building has no units"),

    // Step 4 — Unit numbering
    // Step 4 — Unit numbering
    numbering: z.object({
        unified: z.boolean(),
        rules: z.object({ parcel: numberingRule, utility: numberingRule, parking: numberingRule }),
    }),
})
    // Whole-form rule: the numbering must not create the same unit number twice
    .superRefine((data, ctx) => {
        const units = generateUnitNumbers(data.info.code, data.levels, data.numbering);
        const dupes = findDuplicates(units);
        if (dupes.length > 0) {
            ctx.addIssue({
                code: "custom",
                path: ["numbering", "unified"], // shown on the numbering step
                message: `Duplicate unit numbers (e.g. ${dupes.slice(0, 3).join(", ")}) — change the numbering rules`,
            });
        }
    });

export type BuildingFormInput = z.input<typeof buildingFormSchema>;
export type BuildingFormValues = z.output<typeof buildingFormSchema>;

// Which part of the form each step validates when pressing "Next"
export const BUILDING_STEPS = ["info", "location", "levels", "numbering"] as const;

// ---------- Edit Building (2 steps) ----------

// Same Info + Location steps as "Add Building", plus the status.
// The code stays in "info" (shown read-only) but is not sent to the API,
// so it is not validated (seeded codes like "BLD-001" don't follow the Add rule).
export const buildingEditSchema = z.object({
    info: buildingInfoSchema.extend({ code: z.string() }),
    location: buildingLocationSchema,
    status: z.enum(["active", "inactive"]),
});

export type BuildingEditInput = z.input<typeof buildingEditSchema>;
export type BuildingEditValues = z.output<typeof buildingEditSchema>;

// Which part of the form each Edit step validates when pressing "Next"
export const BUILDING_EDIT_STEPS = ["info", "location"] as const;

// The part both forms share: the Info and Location step components use this type,
// so they work inside the Add form and the Edit form
export type BuildingStepsInput = Pick<BuildingFormInput, "info" | "location">;
// ---------- Add Level (2 steps) ----------

export const LEVEL_KINDS = ["basement", "ground", "floor", "roof"] as const;
export const LEVEL_SETUPS = ["empty", "custom", "copy"] as const;

// An existing level, used to check for duplicates
export type ExistingLevel = { buildingId: string; order: number; kind: (typeof LEVEL_KINDS)[number] };

// Schema FACTORY: the rules depend on data (the building's existing levels),
// so we build the schema with that data instead of a fixed schema
export function makeLevelFormSchema(existing: ExistingLevel[]) {
    return z
        .object({
            // Step 1 — Level information
            buildingId: z.string().min(1, "Select a building"),
            kind: z.enum(LEVEL_KINDS),
            number: z.number({ error: "Enter a number" }).int("Whole numbers only").min(1, "Must be 1 or more").max(200, "Maximum 200"),
            name: z.string().trim().min(1, "Enter a name"),
            description: z.string().max(250, "Maximum 250 characters"),
            tags: z.array(z.string()),

            // Step 2 — Unit setup
            setup: z.enum(LEVEL_SETUPS),
            parcel: count,
            utility: count,
            parking: count,
            copyFromLevelId: z.string(),
        })
        .superRefine((d, ctx) => {
            // 1) The level must not already exist in this building
            const inBuilding = existing.filter((l) => l.buildingId === d.buildingId);
            const order = orderFor(d.kind, d.number, inBuilding.map((l) => l.order));
            const taken = d.kind === "roof" ? inBuilding.some((l) => l.kind === "roof") : inBuilding.some((l) => l.order === order);
            if (d.buildingId && taken) {
                ctx.addIssue({ code: "custom", path: ["number"], message: "This level already exists in the building" });
            }

            // 2) "Copy" needs a level to copy from
            if (d.setup === "copy" && !d.copyFromLevelId) {
                ctx.addIssue({ code: "custom", path: ["copyFromLevelId"], message: "Choose a level to copy" });
            }

            // 3) "Custom" needs at least one unit
            if (d.setup === "custom" && d.parcel + d.utility + d.parking === 0) {
                ctx.addIssue({ code: "custom", path: ["parcel"], message: "Enter at least one unit (or choose Empty level)" });
            }
        });
}

export type LevelFormInput = z.input<ReturnType<typeof makeLevelFormSchema>>;
export type LevelFormValues = z.output<ReturnType<typeof makeLevelFormSchema>>;

// Fields checked when pressing "Next" on step 1
export const LEVEL_STEP1_FIELDS = ["buildingId", "kind", "number", "name", "description"] as const;
// ---------- Edit Level (name only) ----------

export const levelEditSchema = z.object({
    name: z.string().trim().min(1, "Enter a name").max(60, "Maximum 60 characters"),
});

export type LevelEditInput = z.input<typeof levelEditSchema>;
export type LevelEditValues = z.output<typeof levelEditSchema>;

// ---------- Edit Unit ----------

export const unitEditSchema = z.object({
    number: z.string().trim().min(1, "Enter the unit number").max(30, "Maximum 30 characters"),
    type: z.enum(UNIT_TYPES, { error: "Select a unit type" }),
    areaSqm: z.number({ error: "Enter a number" }).positive("Must be more than 0").optional(), // empty = no area
});

export type UnitEditInput = z.input<typeof unitEditSchema>;
export type UnitEditValues = z.output<typeof unitEditSchema>;
