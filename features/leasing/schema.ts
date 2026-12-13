/**
 * File: features/leasing/schema.ts
 * Purpose: Zod rules of the Leasing forms (Step 38b) — the same rules as the API schemas (src/leasing/**.schema.ts):
 *          enquiry, viewing, offer (draft terms), party (person / company + contact person, Qatar rules), the leasing data
 *          of a unit, and short text steps (reason ≥ 10, optional note). Amounts are typed as text and turned into numbers
 *          by payload.ts ("" = empty). The API checks everything again.
 */
import { z } from "zod";
import { checkQatarRules, ID_TYPES, PHONE_CODES, PHONE_DIGITS } from "@/config/qatar";
import { ENQUIRY_SOURCES, FURNISHINGS, PAYMENT_FREQUENCIES, VIEWING_OUTCOMES } from "./types";

// "" or a QAR amount with up to 2 decimals
const moneyText = z.string().trim().regex(/^(\d{1,10}(\.\d{1,2})?)?$/, "An amount, e.g. 8500 or 8500.50");
const requiredMoney = z.string().trim().regex(/^\d{1,10}(\.\d{1,2})?$/, "Enter an amount, e.g. 8500");
const optionalDate = z.union([z.iso.date("Use a valid date"), z.literal("")]);
const optionalEmail = z.union([z.email("Enter a valid email address"), z.literal("")]);
const wholeNumber = (min: number, max: number, label: string) => z.number(`Enter ${label}`).int("Whole number").min(min, `At least ${min}`).max(max, `At most ${max}`);

// ---------- Enquiry ----------

export const enquiryFormSchema = z
    .object({
        buildingId: z.string().min(1, "Select a building"),
        unitIds: z.array(z.string()).max(20, "At most 20 units"),
        partyId: z.string(), // "" = no party yet
        prospectName: z.string().trim().min(2, "Enter the prospect's name").max(150),
        phoneCode: z.enum(PHONE_CODES),
        phone: z.string().trim().regex(PHONE_DIGITS, "Digits only, 7–12 numbers"),
        prospectEmail: optionalEmail,
        budgetMonthly: moneyText,
        wantedFrom: optionalDate,
        unitType: z.string().trim().max(40),
        source: z.enum(ENQUIRY_SOURCES),
        agentName: z.string().trim().max(100),
        assignedToId: z.string(),
        notes: z.string().trim().max(2000),
    })
    .superRefine((d, ctx) => {
        if (d.phoneCode === "+974" && d.phone.length !== 8) ctx.addIssue({ code: "custom", path: ["phone"], message: "Qatar numbers have 8 digits" });
        if (d.source === "AGENT" && !d.agentName) ctx.addIssue({ code: "custom", path: ["agentName"], message: "Enter the agent's name" });
    });
export type EnquiryFormValues = z.infer<typeof enquiryFormSchema>;

// ---------- Viewing ----------

export const viewingFormSchema = z.object({
    unitId: z.string().min(1, "Select a unit"),
    date: z.iso.date("Choose a date"),
    time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a time"),
    outcome: z.union([z.enum(VIEWING_OUTCOMES), z.literal("")]), // "" = planned
    notes: z.string().trim().max(2000),
});
export type ViewingFormValues = z.infer<typeof viewingFormSchema>;

// ---------- Offer ----------

export const offerFormSchema = z.object({
    unitId: z.string().min(1, "Select a unit"),
    monthlyRent: requiredMoney,
    paymentFrequency: z.enum(PAYMENT_FREQUENCIES),
    chequeCount: wholeNumber(1, 60, "the number of cheques"),
    depositAmount: moneyText,
    freeMonths: wholeNumber(0, 12, "the free months"),
    startDate: z.iso.date("Choose the start date"),
    termMonths: wholeNumber(1, 120, "the term in months"),
    terms: z.string().trim().max(2000),
    validUntil: optionalDate, // "" = the settings' default
});
export type OfferFormValues = z.infer<typeof offerFormSchema>;

// ---------- Party ----------

const idTypeOrEmpty = z.union([z.enum(ID_TYPES), z.literal("")]);

export const partyFormSchema = z
    .object({
        type: z.enum(["INDIVIDUAL", "COMPANY"]),
        name: z.string().trim().min(2, "Enter the name").max(150),
        nameAr: z.string().trim().max(150),
        idType: idTypeOrEmpty,
        idNumber: z.string().trim().max(30),
        crNumber: z.union([z.string().trim().regex(/^\d+(\/\d+)?$/, "Digits, optionally with a branch (e.g. 123456/1)"), z.literal("")]),
        phoneCode: z.enum(PHONE_CODES),
        phone: z.string().trim().regex(PHONE_DIGITS, "Digits only, 7–12 numbers"),
        email: optionalEmail,
        city: z.string().trim().max(60),
        zone: z.string().trim().max(10),
        street: z.string().trim().max(10),
        buildingNo: z.string().trim().max(10),
        contactName: z.string().trim().max(100),
        contactPhoneCode: z.enum(PHONE_CODES),
        contactPhone: z.string().trim(),
        contactEmail: optionalEmail,
        contactIdType: idTypeOrEmpty,
        contactIdNumber: z.string().trim().max(30),
        notes: z.string().trim().max(2000),
        status: z.enum(["ACTIVE", "INACTIVE"]),
    })
    .superRefine((d, ctx) => {
        if (d.type === "INDIVIDUAL") {
            // The person's own phone / ID (the same Qatar rules as residents and staff)
            checkQatarRules({ phoneCode: d.phoneCode, phone: d.phone, idType: d.idType, idNumber: d.idNumber }, ctx);
            return;
        }
        if (d.phoneCode === "+974" && d.phone.length !== 8) ctx.addIssue({ code: "custom", path: ["phone"], message: "Qatar numbers have 8 digits" });
        // A company's contact person becomes the Master Tenant on a lease → name, phone and ID are required
        if (d.contactName.length < 2) ctx.addIssue({ code: "custom", path: ["contactName"], message: "Enter the contact person's name" });
        if (!PHONE_DIGITS.test(d.contactPhone)) ctx.addIssue({ code: "custom", path: ["contactPhone"], message: "Digits only, 7–12 numbers" });
        else if (d.contactPhoneCode === "+974" && d.contactPhone.length !== 8) ctx.addIssue({ code: "custom", path: ["contactPhone"], message: "Qatar numbers have 8 digits" });
        if (!d.contactIdType || !d.contactIdNumber) ctx.addIssue({ code: "custom", path: ["contactIdNumber"], message: "Enter the contact person's ID type and number" });
        else if (d.contactIdType === "QID" && !/^\d{11}$/.test(d.contactIdNumber)) ctx.addIssue({ code: "custom", path: ["contactIdNumber"], message: "QID must be 11 digits" });
    });
export type PartyFormValues = z.infer<typeof partyFormSchema>;

// ---------- Unit leasing data ----------

export const leasableUnitFormSchema = z.object({
    leasable: z.boolean(),
    askingRent: moneyText,
    furnishing: z.enum(FURNISHINGS),
    parkingSpaces: wholeNumber(0, 50, "the parking spaces"),
    notes: z.string().trim().max(2000),
});
export type LeasableUnitFormValues = z.infer<typeof leasableUnitFormSchema>;

// ---------- Short text steps (reason / note) ----------

export const REASON_MIN = 10; // same as the API (leasing.schema.ts)

export const textFormSchema = (min: number) =>
    z.object({ text: min > 0 ? z.string().trim().min(min, `At least ${min} characters`).max(1000) : z.string().trim().max(1000) });
export type TextFormValues = { text: string };
