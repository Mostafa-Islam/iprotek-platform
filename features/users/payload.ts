/**
 * File: features/users/payload.ts
 * Purpose: Resident form values ↔ API body.
 *          - toResidentPayload: form → POST / PATCH body (phone joined, "" → null, lease only for tenants; moveDate
 *            is used by the API only when the unit changes, moveOutDate only for an inactive resident)
 *          - toResidentFormValues: resident → Edit form values
 *          - emptyResidentValues: Add form start values (optionally preset to one unit)
 */
import { joinPhone, splitPhone } from "@/config/qatar";
import type { ResidentFormValues } from "./schema";
import { TENANT_TYPES, type Resident, type ResidentType } from "./types";

// What POST /residents and PATCH /residents/:id receive (building comes from the unit on the API)
export type ResidentPayload = {
    unitId: string;
    type: ResidentType;
    name: string;
    email: string | null;
    phone: string;
    idType: string | null;
    idNumber: string | null;
    tags: string[];
    appMember: boolean;
    moveInDate: string | null;
    leaseStart: string | null;
    leaseEnd: string | null;
    moveDate: string | null; // edit: a move to another unit (null = today)
    moveOutDate: string | null; // edit: an inactive resident's move-out day
};

// A unit chosen in advance (Add User from the unit detail page)
export type PresetUnit = { buildingId: string; levelId: string; unitId: string };

// Form values → API body
export function toResidentPayload(v: ResidentFormValues): ResidentPayload {
    const isTenant = TENANT_TYPES.includes(v.type);
    return {
        unitId: v.unitId,
        type: v.type,
        name: v.name,
        email: v.email || null,
        phone: joinPhone(v.phoneCode, v.phone),
        idType: v.idType || null,
        idNumber: v.idNumber || null,
        tags: v.tags,
        appMember: v.appMember,
        moveInDate: v.moveInDate || null,
        leaseStart: isTenant ? v.leaseStart || null : null,
        leaseEnd: isTenant ? v.leaseEnd || null : null,
        moveDate: v.moveDate || null,
        moveOutDate: v.moveOutDate || null,
    };
}

// Start values of the Add form (type is chosen in step 1)
export function emptyResidentValues(preset?: PresetUnit): Partial<ResidentFormValues> {
    return {
        buildingId: preset?.buildingId ?? "",
        levelId: preset?.levelId ?? "",
        unitId: preset?.unitId ?? "",
        name: "",
        email: "",
        phoneCode: "+974",
        phone: "",
        idType: "",
        idNumber: "",
        tags: [],
        appMember: true,
        moveInDate: "",
        leaseStart: "",
        leaseEnd: "",
        moveDate: "",
        moveOutDate: "",
    };
}

// Existing resident → Edit form values
export function toResidentFormValues(r: Resident): ResidentFormValues {
    return {
        type: r.type,
        buildingId: r.buildingId,
        levelId: r.levelId,
        unitId: r.unitId,
        name: r.name,
        email: r.email ?? "",
        ...splitPhone(r.phone),
        idType: r.idType ?? "",
        idNumber: r.idNumber ?? "",
        tags: r.tags,
        appMember: r.appMember,
        moveInDate: r.moveInDate ?? "",
        leaseStart: r.leaseStart ?? "",
        leaseEnd: r.leaseEnd ?? "",
        moveDate: "",
        moveOutDate: r.status === "inactive" ? (r.moveOutDate ?? "") : "",
    };
}
