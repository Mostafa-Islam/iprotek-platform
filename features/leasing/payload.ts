/**
 * File: features/leasing/payload.ts
 * Purpose: Form values ↔ API bodies of the Leasing forms (Step 38b): "" → null, amounts as numbers, phones joined
 *          ("+974 55123456"), and edit defaults from the rows the API sent. No rules here (schema.ts / the API).
 */
import { joinPhone, splitPhone, type IdType } from "@/config/qatar";
import type { EnquiryFormValues, LeasableUnitFormValues, OfferFormValues, PartyFormValues, ViewingFormValues } from "./schema";
import type { Enquiry, LeasableUnit, LeasingSettings, Offer, Party, Viewing } from "./types";

const orNull = (v: string) => (v.trim() ? v.trim() : null);
const amount = (v: string) => (v.trim() ? Number(v) : null);
const text = (v: number | undefined) => (v === undefined ? "" : String(v));

// ---------- Enquiry ----------

export const EMPTY_ENQUIRY: EnquiryFormValues = {
    buildingId: "",
    unitIds: [],
    partyId: "",
    prospectName: "",
    phoneCode: "+974",
    phone: "",
    prospectEmail: "",
    budgetMonthly: "",
    wantedFrom: "",
    unitType: "",
    source: "WALK_IN",
    agentName: "",
    assignedToId: "",
    notes: "",
};

export const toEnquiryValues = (e: Enquiry): EnquiryFormValues => {
    const phone = splitPhone(e.prospectPhone);
    return {
        buildingId: e.buildingId,
        unitIds: e.units.map((u) => u.id),
        partyId: e.partyId ?? "",
        prospectName: e.prospectName,
        phoneCode: phone.phoneCode,
        phone: phone.phone,
        prospectEmail: e.prospectEmail ?? "",
        budgetMonthly: text(e.budgetMonthly),
        wantedFrom: e.wantedFrom ?? "",
        unitType: e.unitType ?? "",
        source: e.source,
        agentName: e.agentName ?? "",
        assignedToId: e.assignedToId ?? "",
        notes: e.notes ?? "",
    };
};

export const toEnquiryPayload = (v: EnquiryFormValues) => ({
    buildingId: v.buildingId,
    unitIds: v.unitIds,
    partyId: orNull(v.partyId),
    prospectName: v.prospectName.trim(),
    prospectPhone: joinPhone(v.phoneCode, v.phone),
    prospectEmail: orNull(v.prospectEmail),
    budgetMonthly: amount(v.budgetMonthly),
    wantedFrom: orNull(v.wantedFrom),
    unitType: orNull(v.unitType),
    source: v.source,
    agentName: orNull(v.agentName),
    assignedToId: orNull(v.assignedToId),
    notes: orNull(v.notes),
});
export type EnquiryPayload = ReturnType<typeof toEnquiryPayload>;

// ---------- Viewing ----------

export const toViewingValues = (v: Viewing): ViewingFormValues => ({ unitId: v.unitId, date: v.date, time: v.time, outcome: v.outcome ?? "", notes: v.notes ?? "" });

export const toViewingPayload = (v: ViewingFormValues) => ({ unitId: v.unitId, date: v.date, time: v.time, outcome: v.outcome || null, notes: orNull(v.notes) });
export type ViewingPayload = ReturnType<typeof toViewingPayload>;

// ---------- Offer ----------

// A new offer: the unit's asking rent and the settings' defaults (deposit = N months of rent, recorded only)
export function emptyOffer(defaults: LeasingSettings, unit?: { id: string; askingRent?: number }, wantedFrom?: string): OfferFormValues {
    const rent = unit?.askingRent;
    return {
        unitId: unit?.id ?? "",
        monthlyRent: text(rent),
        paymentFrequency: "MONTHLY",
        chequeCount: defaults.defaultChequeCount,
        depositAmount: rent ? String(Math.round(rent * defaults.defaultDepositMonths * 100) / 100) : "",
        freeMonths: 0,
        startDate: wantedFrom ?? "",
        termMonths: defaults.defaultTermMonths,
        terms: "",
        validUntil: "",
    };
}

export const toOfferValues = (o: Offer): OfferFormValues => ({
    unitId: o.unitId,
    monthlyRent: String(o.monthlyRent),
    paymentFrequency: o.paymentFrequency,
    chequeCount: o.chequeCount,
    depositAmount: text(o.depositAmount),
    freeMonths: o.freeMonths,
    startDate: o.startDate,
    termMonths: o.termMonths,
    terms: o.terms ?? "",
    validUntil: o.validUntil,
});

export const toOfferPayload = (enquiryId: string, v: OfferFormValues) => ({
    enquiryId,
    unitId: v.unitId,
    monthlyRent: Number(v.monthlyRent),
    paymentFrequency: v.paymentFrequency,
    chequeCount: v.chequeCount,
    depositAmount: amount(v.depositAmount),
    freeMonths: v.freeMonths,
    startDate: v.startDate,
    termMonths: v.termMonths,
    terms: orNull(v.terms),
    validUntil: orNull(v.validUntil),
});
export type OfferPayload = ReturnType<typeof toOfferPayload>;

// ---------- Party ----------

export const EMPTY_PARTY: PartyFormValues = {
    type: "INDIVIDUAL",
    name: "",
    nameAr: "",
    idType: "",
    idNumber: "",
    crNumber: "",
    phoneCode: "+974",
    phone: "",
    email: "",
    city: "",
    zone: "",
    street: "",
    buildingNo: "",
    contactName: "",
    contactPhoneCode: "+974",
    contactPhone: "",
    contactEmail: "",
    contactIdType: "",
    contactIdNumber: "",
    notes: "",
    status: "ACTIVE",
};

// Edit defaults (only from the party page, where users with leasing.edit get the full ID numbers)
export const toPartyValues = (p: Party): PartyFormValues => {
    const phone = splitPhone(p.phone);
    const contact = p.contactPhone ? splitPhone(p.contactPhone) : { phoneCode: "+974" as const, phone: "" };
    return {
        type: p.type,
        name: p.name,
        nameAr: p.nameAr ?? "",
        idType: (p.idType ?? "") as IdType | "",
        idNumber: p.idNumber ?? "",
        crNumber: p.crNumber ?? "",
        phoneCode: phone.phoneCode,
        phone: phone.phone,
        email: p.email ?? "",
        city: p.city ?? "",
        zone: p.zone ?? "",
        street: p.street ?? "",
        buildingNo: p.buildingNo ?? "",
        contactName: p.contactName ?? "",
        contactPhoneCode: contact.phoneCode,
        contactPhone: contact.phone,
        contactEmail: p.contactEmail ?? "",
        contactIdType: (p.contactIdType ?? "") as IdType | "",
        contactIdNumber: p.contactIdNumber ?? "",
        notes: p.notes ?? "",
        status: p.status,
    };
};

export function toPartyPayload(v: PartyFormValues) {
    const company = v.type === "COMPANY";
    return {
        type: v.type,
        name: v.name.trim(),
        nameAr: orNull(v.nameAr),
        idType: company ? null : v.idType || null,
        idNumber: company ? null : orNull(v.idNumber),
        crNumber: orNull(v.crNumber),
        phone: joinPhone(v.phoneCode, v.phone),
        email: orNull(v.email),
        city: orNull(v.city),
        zone: orNull(v.zone),
        street: orNull(v.street),
        buildingNo: orNull(v.buildingNo),
        contactName: company ? orNull(v.contactName) : null,
        contactPhone: company && v.contactPhone ? joinPhone(v.contactPhoneCode, v.contactPhone) : null,
        contactEmail: company ? orNull(v.contactEmail) : null,
        contactIdType: company ? v.contactIdType || null : null,
        contactIdNumber: company ? orNull(v.contactIdNumber) : null,
        notes: orNull(v.notes),
        status: v.status,
    };
}
export type PartyPayload = ReturnType<typeof toPartyPayload>;

// ---------- Unit leasing data ----------

export const toLeasableUnitValues = (u: LeasableUnit): LeasableUnitFormValues => ({
    leasable: u.configured ? u.leasable : true, // first time: "leasable" is what the user came to set
    askingRent: text(u.askingRent),
    furnishing: u.furnishing ?? "UNFURNISHED",
    parkingSpaces: u.parkingSpaces,
    notes: u.notes ?? "",
});

export const toLeasableUnitPayload = (v: LeasableUnitFormValues) => ({
    leasable: v.leasable,
    askingRent: amount(v.askingRent),
    furnishing: v.furnishing,
    parkingSpaces: v.parkingSpaces,
    notes: orNull(v.notes),
});
export type LeasableUnitPayload = ReturnType<typeof toLeasableUnitPayload>;
