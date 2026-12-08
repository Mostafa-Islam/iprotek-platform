/**
 * File: config/qatar.ts
 * Purpose: Qatar market settings shared by every people form (admins, residents…):
 *          ID types, phone country codes, the QID / +974 phone rules, and phone split/join helpers.
 *          Features import from here, never from each other.
 */
import type { z } from "zod";

// Qatar ID types (TimeTec uses MYKAD etc. for Malaysia)
// ⚠ COPY in the API src/common/qatar.ts (it refuses other types) — change both
export const ID_TYPES = ["QID", "Passport", "Employee ID", "Work Permit", "Driving License", "Other"] as const;
export type IdType = (typeof ID_TYPES)[number];

// Country codes for the phone field (Qatar first, then GCC and common expat countries)
export const PHONE_CODES = ["+974", "+971", "+966", "+965", "+973", "+968", "+20", "+91", "+63", "+92", "+94", "+977"] as const;
export type PhoneCode = (typeof PHONE_CODES)[number];

// Phone digits after the country code (any country)
export const PHONE_DIGITS = /^\d{7,12}$/;

// Fields the Qatar rules look at (part of a bigger form)
type PersonFields = { phoneCode: string; phone: string; idType: string; idNumber: string };

// Qatar rules for a form's superRefine:
//   +974 numbers have 8 digits, QID has 11 digits, ID type and number go together
export function checkQatarRules(d: PersonFields, ctx: z.RefinementCtx) {
    if (d.phoneCode === "+974" && d.phone.length !== 8) {
        ctx.addIssue({ code: "custom", path: ["phone"], message: "Qatar numbers have 8 digits" });
    }
    if (d.idType === "QID" && !/^\d{11}$/.test(d.idNumber)) {
        ctx.addIssue({ code: "custom", path: ["idNumber"], message: "QID must be 11 digits" });
    }
    if (d.idType && !d.idNumber) ctx.addIssue({ code: "custom", path: ["idNumber"], message: "Enter the ID number" });
    if (!d.idType && d.idNumber) ctx.addIssue({ code: "custom", path: ["idType"], message: "Select the ID type" });
}

// "+974 5512 3456" → { phoneCode: "+974", phone: "55123456" } (unknown code → +974 and all digits)
export function splitPhone(full: string): { phoneCode: PhoneCode; phone: string } {
    const [code, ...rest] = full.split(" ");
    const known = PHONE_CODES.find((c) => c === code);
    return { phoneCode: known ?? "+974", phone: (known ? rest.join("") : full).replace(/\D/g, "") };
}

// { "+974", "55123456" } → "+974 55123456" (the format stored by the API)
export const joinPhone = (phoneCode: string, phone: string) => `${phoneCode} ${phone}`;
