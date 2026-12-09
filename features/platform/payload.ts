/**
 * File: features/platform/payload.ts
 * Purpose: Form values ⇄ API bodies of the Super Admin portal:
 *          - toCompanyPayload: company form → POST / PATCH body (phone joined, "" → null; create adds the admin + modules)
 *          - toCompanyFormValues / EMPTY_COMPANY_VALUES: company → edit form / empty create form
 *          - toModulePayload: module form → PUT body
 */
import { joinPhone, splitPhone } from "@/config/qatar";
import type { CompanyFormValues, ModuleFormValues } from "./schema";
import type { CompanyDetail, CompanyModuleInfo } from "./types";

const orNull = (v: string) => (v.trim() ? v.trim() : null);

// Profile body (PATCH), or the create body (POST) with the time zone, first admin and modules
export function toCompanyPayload(v: CompanyFormValues, create: boolean) {
    const profile = {
        name: v.name.trim(),
        nameAr: orNull(v.nameAr),
        crNumber: orNull(v.crNumber),
        contactName: orNull(v.contactName),
        contactEmail: orNull(v.contactEmail),
        phone: v.phone ? joinPhone(v.phoneCode, v.phone) : null,
        city: orNull(v.city),
        zone: orNull(v.zone),
        street: orNull(v.street),
        buildingNo: orNull(v.buildingNo),
    };
    if (!create) return profile;
    return { ...profile, timeZone: v.timeZone, admin: { name: v.adminName.trim(), email: v.adminEmail.trim() }, modules: v.modules };
}

export const EMPTY_COMPANY_VALUES: CompanyFormValues = {
    name: "",
    nameAr: "",
    crNumber: "",
    contactName: "",
    contactEmail: "",
    phoneCode: "+974",
    phone: "",
    city: "Doha",
    zone: "",
    street: "",
    buildingNo: "",
    timeZone: "Asia/Qatar",
    adminName: "",
    adminEmail: "",
    modules: ["maintenance"],
};

// Company → edit form (time zone shown read-only: it lives in the company's General settings)
export function toCompanyFormValues(c: CompanyDetail): CompanyFormValues {
    return {
        ...EMPTY_COMPANY_VALUES,
        name: c.name,
        nameAr: c.nameAr ?? "",
        crNumber: c.crNumber ?? "",
        contactName: c.contactName ?? "",
        contactEmail: c.contactEmail ?? "",
        ...(c.phone ? splitPhone(c.phone) : { phoneCode: "+974" as const, phone: "" }),
        city: c.city ?? "",
        zone: c.zone ?? "",
        street: c.street ?? "",
        buildingNo: c.buildingNo ?? "",
        timeZone: c.timeZone,
        modules: [],
    };
}

// Module → its form
export const toModuleFormValues = (m: CompanyModuleInfo): ModuleFormValues => ({
    enabled: m.enabled,
    startsAt: m.startsAt ?? "",
    expiresAt: m.expiresAt ?? "",
    notes: m.notes ?? "",
});

// Module form → PUT body ("" → null)
export const toModulePayload = (v: ModuleFormValues) => ({
    enabled: v.enabled,
    startsAt: v.startsAt || null,
    expiresAt: v.expiresAt || null,
    notes: orNull(v.notes),
});
