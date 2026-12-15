/**
 * File: features/leasing/payload.ts
 * Purpose: Form values ↔ API bodies of the Leasing forms (Step 38b): "" → null, amounts as numbers, phones joined
 *          ("+974 55123456"), and edit defaults from the rows the API sent. No rules here (schema.ts / the API).
 */
import { joinPhone, splitPhone, type IdType } from "@/config/qatar";
import type {
    ContractEditFormValues,
    EnquiryFormValues,
    LeasableUnitFormValues,
    LeaseContractFormValues,
    ManagementContractFormValues,
    OfferFormValues,
    PartyFormValues,
    ViewingFormValues,
} from "./schema";
import type { Contract, Enquiry, LeasableUnit, LeasingFormOptions, LeasingSettings, Offer, Party, Viewing } from "./types";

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
    agentPartyId: "",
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
        agentPartyId: e.agentPartyId ?? "",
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
    agentPartyId: orNull(v.agentPartyId),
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
export function emptyOffer(defaults: LeasingSettings, unit?: { id: string; askingRent?: number }, wantedFrom?: string, agentPartyId?: string): OfferFormValues {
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
        agentPartyId: agentPartyId ?? "",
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
    agentPartyId: o.agentParty?.id ?? "",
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
    agentPartyId: orNull(v.agentPartyId),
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
    isAgent: false,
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
        isAgent: p.isAgent,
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
        isAgent: v.isAgent,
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

// ---------- Contracts (Step 38b-2) ----------

// A new lease: from an accepted offer (its enquiry's party as the tenant) or typed in (the settings' defaults)
export function emptyLeaseContract(defaults: LeasingSettings, offer?: Offer): LeaseContractFormValues {
    return {
        ownerPartyId: "",
        tenantMode: "party",
        tenantPartyId: offer?.enquiry.partyId ?? "",
        residentId: "",
        unitId: "",
        monthlyRent: "",
        paymentFrequency: "MONTHLY",
        chequeCount: defaults.defaultChequeCount,
        depositAmount: "",
        freeMonths: 0,
        startDate: "",
        endDate: "",
        noticeMonths: defaults.defaultNoticeMonths,
        renewalTerms: "",
        terms: "",
        notes: "",
        registrationNumber: "",
        registrationDate: "",
        agentPartyId: offer?.agentParty?.id ?? "",
    };
}

// Lease body: from an offer only the parties and extras (the API copies the offer's terms)
export function toLeaseContractPayload(v: LeaseContractFormValues, offerId?: string) {
    const extras = {
        kind: "TENANT_LEASE" as const,
        ownerPartyId: v.ownerPartyId,
        noticeMonths: v.noticeMonths,
        renewalTerms: orNull(v.renewalTerms),
        terms: orNull(v.terms),
        registrationNumber: orNull(v.registrationNumber),
        registrationDate: orNull(v.registrationDate),
        notes: orNull(v.notes),
        tenantPartyId: v.tenantMode === "party" ? orNull(v.tenantPartyId) : null,
        residentId: v.tenantMode === "resident" ? orNull(v.residentId) : null,
        agentPartyId: orNull(v.agentPartyId), // commission terms = the settings' defaults
    };
    if (offerId) return { ...extras, offerId };
    return {
        ...extras,
        unitId: v.unitId,
        monthlyRent: Number(v.monthlyRent),
        paymentFrequency: v.paymentFrequency,
        chequeCount: v.chequeCount,
        depositAmount: amount(v.depositAmount),
        freeMonths: v.freeMonths,
        startDate: v.startDate,
        endDate: v.endDate,
    };
}

export function emptyManagementContract(defaults: LeasingSettings): ManagementContractFormValues {
    return {
        ownerPartyId: "",
        buildingId: "",
        coverage: "whole",
        levelCodes: [],
        unitIds: [],
        startDate: "",
        endDate: "",
        feeType: "PERCENT",
        feeValue: "",
        paymentFrequency: "MONTHLY",
        services: ["LEASING", "RENT_COLLECTION", "MAINTENANCE"],
        noticeMonths: defaults.defaultNoticeMonths,
        renewalTerms: "",
        terms: "",
        notes: "",
        registrationNumber: "",
        registrationDate: "",
    };
}

// Agreement body: chosen levels become their units (the API stores units; none = the whole building)
export function toManagementPayload(v: ManagementContractFormValues, units: LeasingFormOptions["units"]) {
    const unitIds =
        v.coverage === "whole"
            ? []
            : [...new Set([...units.filter((u) => u.buildingId === v.buildingId && v.levelCodes.includes(u.levelCode)).map((u) => u.id), ...v.unitIds])];
    return {
        kind: "MANAGEMENT" as const,
        ownerPartyId: v.ownerPartyId,
        buildingId: v.buildingId,
        unitIds,
        startDate: v.startDate,
        endDate: v.endDate,
        feeType: v.feeType,
        feeValue: Number(v.feeValue),
        paymentFrequency: v.paymentFrequency,
        services: v.services,
        noticeMonths: v.noticeMonths,
        renewalTerms: orNull(v.renewalTerms),
        terms: orNull(v.terms),
        registrationNumber: orNull(v.registrationNumber),
        registrationDate: orNull(v.registrationDate),
        notes: orNull(v.notes),
    };
}
export type ContractPayload = ReturnType<typeof toLeaseContractPayload> | ReturnType<typeof toManagementPayload>;

export const toContractEditValues = (c: Contract & { renewalTerms?: string; terms?: string; notes?: string }): ContractEditFormValues => ({
    registrationNumber: c.registrationNumber ?? "",
    registrationDate: c.registrationDate ?? "",
    renewalTerms: c.renewalTerms ?? "",
    notes: c.notes ?? "",
    terms: c.terms ?? "",
    noticeMonths: c.noticeMonths,
    startDate: c.startDate,
    endDate: c.endDate,
    monthlyRent: text(c.monthlyRent),
    paymentFrequency: c.paymentFrequency ?? "MONTHLY",
    chequeCount: c.chequeCount ?? 12,
    depositAmount: text(c.depositAmount),
    freeMonths: c.freeMonths,
    feeType: c.feeType ?? "PERCENT",
    feeValue: text(c.feeValue),
    services: c.services,
});

// Edit body: after signing only registration, renewal terms and notes are sent (the terms are frozen)
export function toContractUpdatePayload(v: ContractEditFormValues, kind: "TENANT_LEASE" | "MANAGEMENT", draft: boolean) {
    const always = { registrationNumber: orNull(v.registrationNumber), registrationDate: orNull(v.registrationDate), renewalTerms: orNull(v.renewalTerms), notes: orNull(v.notes) };
    if (!draft) return always;
    const both = { ...always, terms: orNull(v.terms), noticeMonths: v.noticeMonths, startDate: v.startDate, endDate: v.endDate, paymentFrequency: v.paymentFrequency };
    if (kind === "TENANT_LEASE") {
        return { ...both, monthlyRent: Number(v.monthlyRent), chequeCount: v.chequeCount, depositAmount: amount(v.depositAmount), freeMonths: v.freeMonths };
    }
    return { ...both, feeType: v.feeType, feeValue: Number(v.feeValue), services: v.services };
}
export type ContractUpdatePayload = ReturnType<typeof toContractUpdatePayload>;
