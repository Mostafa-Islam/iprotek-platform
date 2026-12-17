/**
 * File: features/services/schema.ts
 * Purpose: Zod rules of the longer Resident Services forms (Step 43, same limits as the API): the service (catalogue) and the move-in /
 *          move-out form. The API checks everything again.
 */
import { z } from "zod";
import { CONDITIONS, RESIDENT_TYPES, SERVICE_CATEGORIES, type Inspection, type Service } from "./types";

// ---------- Service ----------

const TIME = /^(([01]\d|2[0-3]):[0-5]\d|24:00)$/;
const whole = (min: number, max: number) => z.int("Whole number").min(min, `From ${min}`).max(max, `At most ${max}`);

export const serviceFormSchema = z
    .object({
        name: z.string().trim().min(2, "Name is required").max(100, "Maximum 100 characters"),
        nameAr: z.string().trim().max(100, "Maximum 100 characters"),
        category: z.enum(SERVICE_CATEGORIES),
        description: z.string().trim().max(2000, "Maximum 2000 characters"),
        price: z.string().trim().refine((v) => v === "" || (/^\d+(\.\d{1,2})?$/.test(v) && Number(v) > 0 && Number(v) <= 1_000_000), "An amount in QAR, or empty for a free service"),
        durationMinutes: whole(15, 720),
        hours: z.array(z.object({ open: z.boolean(), from: z.string().regex(TIME), to: z.string().regex(TIME) })).length(7),
        capacity: whole(1, 100),
        minNoticeHours: whole(0, 168),
        maxAdvanceDays: whole(1, 365),
        cancelCutoffHours: whole(0, 168),
        allowedTypes: z.array(z.enum(RESIDENT_TYPES)).min(1, "Choose who may order"),
        requiresApproval: z.boolean(),
        everywhere: z.boolean(),
        buildingIds: z.array(z.string()),
        status: z.enum(["ACTIVE", "INACTIVE"]),
    })
    .superRefine((v, ctx) => {
        const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
        if (!v.hours.some((d) => d.open)) ctx.addIssue({ code: "custom", path: ["hours"], message: "Open the service on at least one day" });
        else if (v.hours.some((d) => d.open && minutes(d.to) - minutes(d.from) < v.durationMinutes)) ctx.addIssue({ code: "custom", path: ["hours"], message: "Every open day must be long enough for one visit" });
        if (!v.everywhere && v.buildingIds.length === 0) ctx.addIssue({ code: "custom", path: ["buildingIds"], message: "Choose at least one building" });
    });
export type ServiceFormValues = z.infer<typeof serviceFormSchema>;

export const toServiceValues = (s: Service | undefined, allBuildings: boolean): ServiceFormValues => ({
    name: s?.name ?? "",
    nameAr: s?.nameAr ?? "",
    category: s?.category ?? "CLEANING",
    description: s?.description ?? "",
    price: s?.price?.toString() ?? "",
    durationMinutes: s?.durationMinutes ?? 60,
    hours: Array.from({ length: 7 }, (_, i) => {
        const day = s ? s.openingHours[i] : { open: "08:00", close: "18:00" };
        return { open: !!day, from: day?.open ?? "08:00", to: day?.close ?? "18:00" };
    }),
    capacity: s?.capacity ?? 1,
    minNoticeHours: s?.minNoticeHours ?? 12,
    maxAdvanceDays: s?.maxAdvanceDays ?? 30,
    cancelCutoffHours: s?.cancelCutoffHours ?? 24,
    allowedTypes: s?.allowedTypes ?? [...RESIDENT_TYPES],
    requiresApproval: s?.requiresApproval ?? false,
    everywhere: s ? s.buildings.length === 0 : allBuildings,
    buildingIds: s?.buildings.map((b) => b.id) ?? [],
    status: s?.status ?? "ACTIVE",
});

// Form → body of POST / PATCH /services
export const toServicePayload = ({ hours, everywhere, buildingIds, price, nameAr, description, ...v }: ServiceFormValues) => ({
    ...v,
    nameAr: nameAr || null,
    description: description || null,
    price: price === "" ? null : Number(price),
    openingHours: hours.map((d) => (d.open ? { open: d.from, close: d.to } : null)),
    buildingIds: everywhere ? [] : buildingIds,
});
export type ServicePayload = ReturnType<typeof toServicePayload>;

// ---------- Move-in / move-out form ----------

// An empty number field gives NaN → null
const emptyNumber = (schema: z.ZodType<number>) => z.preprocess((v) => (typeof v === "number" && Number.isNaN(v) ? null : v), schema.nullable());

export const inspectionFormSchema = z.object({
    inspectedOn: z.string(),
    notes: z.string().trim().max(2000, "Maximum 2000 characters"),
    // itemId, not id: the field array uses "id" for itself
    items: z
        .array(
            z.object({
                itemId: z.string(),
                room: z.string().trim().min(1, "Type the room").max(60),
                name: z.string().trim().min(1, "Type the item").max(100, "Maximum 100 characters"),
                condition: z.enum(CONDITIONS).nullable(),
                note: z.string().trim().max(500, "Maximum 500 characters"),
            }),
        )
        .min(1, "Keep at least one item"),
    meters: z.array(z.object({ type: z.enum(["ELECTRICITY", "WATER"]), meterNumber: z.string().trim().max(50), reading: emptyNumber(z.number("Enter the reading").min(0, "0 or more").multipleOf(0.001, "At most 3 decimals")) })),
    keys: z.array(z.object({ name: z.string().trim().min(1, "Type a name").max(60), count: emptyNumber(z.int("Whole number").min(0, "0 or more").max(999)) })),
});
export type InspectionFormInput = z.input<typeof inspectionFormSchema>;
export type InspectionFormValues = z.output<typeof inspectionFormSchema>;

export const toInspectionValues = (f: Inspection): InspectionFormValues => ({
    inspectedOn: f.inspectedOn ?? "",
    notes: f.notes ?? "",
    items: f.items.map((i) => ({ itemId: i.id, room: i.room, name: i.name, condition: i.condition, note: i.note ?? "" })),
    meters: f.meters.map((m) => ({ type: m.type, meterNumber: m.meterNumber ?? "", reading: m.reading })),
    keys: f.keys.map((k) => ({ name: k.name, count: k.count })),
});

// Form → body of PATCH /inspections/:id
export const toInspectionPayload = (v: InspectionFormValues) => ({
    inspectedOn: v.inspectedOn || null,
    notes: v.notes || null,
    items: v.items.map(({ itemId, note, ...i }) => ({ ...i, id: itemId || null, note: note || null })),
    meters: v.meters.map((m) => ({ ...m, meterNumber: m.meterNumber || null })),
    keys: v.keys,
});
export type InspectionPayload = ReturnType<typeof toInspectionPayload>;
