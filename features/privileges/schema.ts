/**
 * File: features/privileges/schema.ts
 * Purpose: Zod rules of the Privileges forms (Step 44, same limits as the API) + form ↔ API shapes: tier, partner, offer, class.
 *          The API checks everything again.
 */
import { z } from "zod";
import { CLASS_KINDS, PARTNER_CATEGORIES, RESIDENT_TYPES, type ClassBase, type Offer, type Partner, type Tier } from "./types";

const name = z.string().trim().min(2, "At least 2 characters").max(100, "Maximum 100 characters");
const text = (max: number) => z.string().trim().max(max, `Maximum ${max} characters`);
const day = z.string().min(1, "Choose a date");
const amount = z.string().trim().refine((v) => v === "" || (/^\d+(\.\d{1,2})?$/.test(v) && Number(v) >= 0), "An amount in QAR, or empty");
const whole = (min: number, max: number) => z.int("Whole number").min(min, `At least ${min}`).max(max, `At most ${max}`);
const status = z.enum(["ACTIVE", "INACTIVE"]);
const END = { message: "The last day can't be before the first day", path: ["endsOn"] };

// ---------- Tier ----------

export const tierFormSchema = z.object({
    name,
    nameAr: text(100),
    color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Choose a colour"),
    benefits: text(2000).min(1, "Describe the benefits"),
    rank: whole(1, 99),
    validMonths: whole(1, 60),
    automatic: z.boolean(),
    autoTypes: z.array(z.enum(RESIDENT_TYPES as [string, ...string[]])),
    autoBuildingIds: z.array(z.string()),
    autoMinRent: amount,
    status,
});
export type TierFormValues = z.infer<typeof tierFormSchema>;

export const toTierValues = (t: Tier | undefined, nextRank: number): TierFormValues => ({
    name: t?.name ?? "",
    nameAr: t?.nameAr ?? "",
    color: t?.color ?? "#1D4ED8",
    benefits: t?.benefits ?? "",
    rank: t?.rank ?? nextRank,
    validMonths: t?.validMonths ?? 12,
    automatic: t?.automatic ?? false,
    autoTypes: t?.autoTypes ?? [],
    autoBuildingIds: t?.autoBuildingIds ?? [],
    autoMinRent: t?.autoMinRent?.toString() ?? "",
    status: t?.status ?? "ACTIVE",
});
export const toTierPayload = (v: TierFormValues) => ({ ...v, nameAr: v.nameAr || null, autoMinRent: v.autoMinRent === "" ? null : Number(v.autoMinRent) });

// ---------- Partner ----------

export const partnerFormSchema = z
    .object({
        name,
        nameAr: text(100),
        category: z.enum(PARTNER_CATEGORIES),
        contactName: text(100),
        contactPhone: text(30),
        contactEmail: z.union([z.literal(""), z.email("Enter a valid email address")]),
        address: text(300),
        startsOn: day,
        endsOn: z.string(),
        status,
    })
    .refine((p) => !p.endsOn || p.endsOn >= p.startsOn, END);
export type PartnerFormValues = z.infer<typeof partnerFormSchema>;

export const toPartnerValues = (p: Partner | undefined, today: string): PartnerFormValues => ({
    name: p?.name ?? "",
    nameAr: p?.nameAr ?? "",
    category: p?.category ?? "DINING",
    contactName: p?.contactName ?? "",
    contactPhone: p?.contactPhone ?? "",
    contactEmail: p?.contactEmail ?? "",
    address: p?.address ?? "",
    startsOn: p?.startsOn ?? today,
    endsOn: p?.endsOn ?? "",
    status: p?.status ?? "ACTIVE",
});
export const toPartnerPayload = (v: PartnerFormValues) => ({ ...v, nameAr: v.nameAr || null, contactName: v.contactName || null, contactPhone: v.contactPhone || null, address: v.address || null, endsOn: v.endsOn || null });

// ---------- Offer ----------

export const offerFormSchema = z
    .object({
        title: name,
        titleAr: text(100),
        description: text(2000).min(1, "Describe the offer"),
        discountText: text(60).min(1, "e.g. 20% off"),
        terms: text(2000),
        startsOn: day,
        endsOn: z.string(),
        maxPerResident: z.string().trim().refine((v) => v === "" || (/^\d+$/.test(v) && Number(v) >= 1 && Number(v) <= 1000), "A whole number, or empty for no limit"),
        tierIds: z.array(z.string()),
        status,
    })
    .refine((o) => !o.endsOn || o.endsOn >= o.startsOn, END);
export type OfferFormValues = z.infer<typeof offerFormSchema>;

export const toOfferValues = (o: Offer | undefined, today: string): OfferFormValues => ({
    title: o?.title ?? "",
    titleAr: o?.titleAr ?? "",
    description: o?.description ?? "",
    discountText: o?.discountText ?? "",
    terms: o?.terms ?? "",
    startsOn: o?.startsOn ?? today,
    endsOn: o?.endsOn ?? "",
    maxPerResident: o?.maxPerResident?.toString() ?? "",
    tierIds: o?.tierIds ?? [],
    status: o?.status ?? "ACTIVE",
});
export const toOfferPayload = (v: OfferFormValues) => ({ ...v, titleAr: v.titleAr || null, terms: v.terms || null, endsOn: v.endsOn || null, maxPerResident: v.maxPerResident === "" ? null : Number(v.maxPerResident) });

// ---------- Class ----------

export const classFormSchema = z
    .object({
        kind: z.enum(CLASS_KINDS),
        title: name,
        titleAr: text(100),
        description: text(2000),
        instructor: text(100),
        buildingId: z.string(), // "" = every building
        placeUnitId: z.string(), // "" = typed text
        placeText: text(200),
        repeat: z.enum(["ONCE", "WEEKLY"]),
        weekdays: z.array(z.number()),
        startsOn: day,
        endsOn: z.string(),
        startTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Choose the time"),
        durationMinutes: whole(15, 480),
        capacity: whole(1, 1000),
        price: amount,
        cutoffHours: whole(0, 168),
        tierIds: z.array(z.string()),
        status,
    })
    .superRefine((c, ctx) => {
        const add = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
        if (!c.placeUnitId && !c.placeText) add("placeText", "Choose a common area or type a place");
        if (c.repeat === "WEEKLY" && c.weekdays.length === 0) add("weekdays", "Choose at least one day");
        if (c.repeat === "WEEKLY" && !c.endsOn) add("endsOn", "Choose the last day");
        if (c.repeat === "WEEKLY" && c.endsOn && c.endsOn < c.startsOn) add("endsOn", END.message);
    });
export type ClassFormValues = z.infer<typeof classFormSchema>;

export const toClassValues = (c: ClassBase | undefined, today: string): ClassFormValues => ({
    kind: c?.kind ?? "GYM",
    title: c?.title ?? "",
    titleAr: c?.titleAr ?? "",
    description: c?.description ?? "",
    instructor: c?.instructor ?? "",
    buildingId: c?.buildingId ?? "",
    placeUnitId: c?.placeUnitId ?? "",
    placeText: c?.placeUnitId ? "" : (c?.placeText ?? ""),
    repeat: c?.repeat ?? "WEEKLY",
    weekdays: c?.weekdays ?? [],
    startsOn: c?.startsOn ?? today,
    endsOn: c?.repeat === "WEEKLY" ? c.endsOn : "",
    startTime: c?.startTime ?? "18:00",
    durationMinutes: c?.durationMinutes ?? 60,
    capacity: c?.capacity ?? 15,
    price: c?.price?.toString() ?? "",
    cutoffHours: c?.cutoffHours ?? 2,
    tierIds: c?.tierIds ?? [],
    status: c?.status ?? "ACTIVE",
});
export const toClassPayload = (v: ClassFormValues) => ({
    ...v,
    titleAr: v.titleAr || null,
    description: v.description || null,
    instructor: v.instructor || null,
    buildingId: v.buildingId || null,
    placeUnitId: v.placeUnitId || null,
    endsOn: v.repeat === "ONCE" ? null : v.endsOn,
    price: v.price === "" ? null : Number(v.price),
});
export type ClassPayload = ReturnType<typeof toClassPayload>;
