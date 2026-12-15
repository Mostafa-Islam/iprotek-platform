/**
 * File: features/leasing/schema.ts
 * Purpose: Zod rules of the Leasing forms (Step 38b) — the same rules as the API schemas (src/leasing/**.schema.ts):
 *          enquiry, viewing, offer (draft terms), party (person / company + contact person, Qatar rules), the leasing data
 *          of a unit, contracts (lease from an offer / typed in, management agreement, edit, the step dialogs), and short
 *          text steps (reason ≥ 10, optional note). Dates "not after today" etc. are checked by the API (lease-rules.ts). Amounts are typed as text and turned into numbers
 *          by payload.ts ("" = empty). The API checks everything again.
 */
import { z } from "zod";
import { checkQatarRules, ID_TYPES, PHONE_CODES, PHONE_DIGITS } from "@/config/qatar";
import { ENQUIRY_SOURCES, FEE_TYPES, FURNISHINGS, MANAGEMENT_SERVICES, PAYMENT_FREQUENCIES, VIEWING_OUTCOMES } from "./types";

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
        agentPartyId: z.string(), // a party marked as agent (Step 40)
        assignedToId: z.string(),
        notes: z.string().trim().max(2000),
    })
    .superRefine((d, ctx) => {
        if (d.phoneCode === "+974" && d.phone.length !== 8) ctx.addIssue({ code: "custom", path: ["phone"], message: "Qatar numbers have 8 digits" });
        if (d.source === "AGENT" && !d.agentName && !d.agentPartyId) ctx.addIssue({ code: "custom", path: ["agentName"], message: "Choose the agent or enter their name" });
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
    agentPartyId: z.string(), // Step 40: copied to the contract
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
        isAgent: z.boolean(), // agent / broker (Step 40)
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

// ---------- Contracts (Step 38b-2) ----------

const registration = {
    registrationNumber: z.string().trim().max(50),
    registrationDate: optionalDate,
};
const contractCommon = {
    ownerPartyId: z.string().min(1, "Select the owner / landlord"),
    noticeMonths: wholeNumber(0, 12, "the notice months"),
    renewalTerms: z.string().trim().max(2000),
    terms: z.string().trim().max(2000),
    notes: z.string().trim().max(2000),
    ...registration,
};

// Tenant lease. fromOffer = the unit, rent and dates come from the accepted offer (only parties and extras here).
// Typed in: the tenant is a party OR an existing current Master Tenant of the unit ("Existing tenant", IMS onboarding).
export const leaseContractFormSchema = (fromOffer: boolean) =>
    z
        .object({
            ...contractCommon,
            tenantMode: z.enum(["party", "resident"]),
            tenantPartyId: z.string(),
            residentId: z.string(),
            unitId: z.string(),
            monthlyRent: moneyText,
            paymentFrequency: z.enum(PAYMENT_FREQUENCIES),
            chequeCount: z.number().int().min(1, "At least 1").max(60, "At most 60"),
            depositAmount: moneyText,
            freeMonths: z.number().int().min(0, "0 or more").max(12, "At most 12"),
            startDate: optionalDate,
            endDate: optionalDate,
            agentPartyId: z.string(), // agent / broker — the commission terms are set on the contract page (Step 40)
        })
        .superRefine((d, ctx) => {
            const need = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
            if (d.tenantMode === "party" && !d.tenantPartyId) need("tenantPartyId", "Select the tenant");
            if (d.tenantMode === "resident" && !d.residentId) need("residentId", "Choose the current Master Tenant");
            if (d.tenantMode === "party" && d.tenantPartyId && d.tenantPartyId === d.ownerPartyId) need("tenantPartyId", "The tenant and the landlord must be different");
            if (fromOffer) return;
            if (!d.unitId) need("unitId", "Select the unit");
            if (!d.monthlyRent) need("monthlyRent", "Enter the monthly rent");
            if (!d.startDate) need("startDate", "Enter the start date");
            if (!d.endDate) need("endDate", "Enter the end date");
            if (d.startDate && d.endDate && d.endDate <= d.startDate) need("endDate", "The end date must be after the start date");
        });
export type LeaseContractFormValues = z.infer<ReturnType<typeof leaseContractFormSchema>>;

// Owner management agreement: the whole building, or chosen levels (all their units) + units
export const managementContractFormSchema = z
    .object({
        ...contractCommon,
        buildingId: z.string().min(1, "Select the building"),
        coverage: z.enum(["whole", "some"]),
        levelCodes: z.array(z.string()),
        unitIds: z.array(z.string()),
        startDate: z.iso.date("Enter the start date"),
        endDate: z.iso.date("Enter the end date"),
        feeType: z.enum(FEE_TYPES),
        feeValue: requiredMoney,
        paymentFrequency: z.enum(PAYMENT_FREQUENCIES),
        services: z.array(z.enum(MANAGEMENT_SERVICES)).min(1, "Pick at least one service"),
    })
    .superRefine((d, ctx) => {
        if (d.coverage === "some" && !d.levelCodes.length && !d.unitIds.length) ctx.addIssue({ code: "custom", path: ["unitIds"], message: "Pick levels or units — or choose the whole building" });
        if (d.endDate <= d.startDate) ctx.addIssue({ code: "custom", path: ["endDate"], message: "The end date must be after the start date" });
        if (d.feeType === "PERCENT" && Number(d.feeValue) > 100) ctx.addIssue({ code: "custom", path: ["feeValue"], message: "A percentage is at most 100" });
    });
export type ManagementContractFormValues = z.infer<typeof managementContractFormSchema>;

// Edit: a DRAFT changes its terms; SIGNED / ACTIVE only the registration, renewal terms and notes (frozen terms)
export const contractEditFormSchema = (kind: "TENANT_LEASE" | "MANAGEMENT", draft: boolean) =>
    z
        .object({
            ...registration,
            renewalTerms: z.string().trim().max(2000),
            notes: z.string().trim().max(2000),
            terms: z.string().trim().max(2000),
            noticeMonths: wholeNumber(0, 12, "the notice months"),
            startDate: z.iso.date("Enter the start date"),
            endDate: z.iso.date("Enter the end date"),
            monthlyRent: moneyText,
            paymentFrequency: z.enum(PAYMENT_FREQUENCIES),
            chequeCount: z.number().int().min(1).max(60),
            depositAmount: moneyText,
            freeMonths: z.number().int().min(0).max(12),
            feeType: z.enum(FEE_TYPES),
            feeValue: moneyText,
            services: z.array(z.enum(MANAGEMENT_SERVICES)),
        })
        .superRefine((d, ctx) => {
            if (!draft) return;
            if (d.endDate <= d.startDate) ctx.addIssue({ code: "custom", path: ["endDate"], message: "The end date must be after the start date" });
            if (kind === "TENANT_LEASE" && !d.monthlyRent) ctx.addIssue({ code: "custom", path: ["monthlyRent"], message: "Enter the monthly rent" });
            if (kind === "MANAGEMENT" && !d.feeValue) ctx.addIssue({ code: "custom", path: ["feeValue"], message: "Enter the fee" });
            if (kind === "MANAGEMENT" && !d.services.length) ctx.addIssue({ code: "custom", path: ["services"], message: "Pick at least one service" });
        });
export type ContractEditFormValues = z.infer<ReturnType<typeof contractEditFormSchema>>;

// ---------- Contract step dialogs ----------

export const signFormSchema = z.object({ signedOn: z.iso.date("Choose the signing date"), ...registration });
export type SignFormValues = z.infer<typeof signFormSchema>;

export const activateFormSchema = z.object({ moveInDate: z.iso.date("Choose the move-in date") });
export type ActivateFormValues = z.infer<typeof activateFormSchema>;

const reasonText = z.string().trim().min(REASON_MIN, `At least ${REASON_MIN} characters`).max(1000);

export const noticeFormSchema = z
    .object({ noticeGivenOn: z.iso.date("Choose the notice date"), plannedEndDate: z.iso.date("Choose the planned end date"), reason: reasonText })
    .refine((d) => d.plannedEndDate > d.noticeGivenOn, { path: ["plannedEndDate"], message: "After the notice date" });
export type NoticeFormValues = z.infer<typeof noticeFormSchema>;

export const endFormSchema = (needReason: boolean) =>
    z.object({ endedOn: z.iso.date("Choose the end date"), reason: needReason ? reasonText : z.string().trim().max(1000) });
export type EndFormValues = { endedOn: string; reason: string };

export const renewFormSchema = z.object({
    termMonths: z.union([z.literal(""), z.string().regex(/^\d{1,3}$/, "Whole months")]),
    amount: moneyText, // new monthly rent (lease) / fee (agreement); "" = the same
});
export type RenewFormValues = z.infer<typeof renewFormSchema>;
